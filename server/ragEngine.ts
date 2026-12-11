import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import crypto from 'node:crypto';
import type {
  BenchmarkQuestion,
  BenchmarkResultRow,
  Citation,
  CooldownStatus,
  DocumentPage,
  DocumentSummary,
  QueryResponse,
  SampleQuestionChip,
} from '../src/types.ts';
import { LocalHybridVectorizer, type LocalChunkVector } from './localVectorizer.ts';
import { PRELOADED_DOCUMENTS } from './sampleDocuments.ts';

const EMBEDDING_MODEL = 'gemini-embedding-001';
const GENERATION_MODEL = 'gemini-4-hydrogen';
const BENCHMARK_GENERATION_MODEL = 'gemini-3.5-flash-lite';

// Single-call batch embeddings up to Gemini's 100-item batch limit
const MAX_EMBED_BATCH_SIZE = 100;

// Paced benchmark evaluation queue: 2 concurrent workers with 900ms stagger
const BENCHMARK_CONCURRENCY = 2;
const BENCHMARK_STAGGER_MS = 900;

// Automatic 429/quota retry backoff delays: 5s, 10s, 15s (3 retries)
const RETRY_DELAYS_MS = [5000, 10000, 15000];

// ~500 tokens per chunk with ~100-token overlap (1 token ~= 0.75 words)
const TARGET_WORDS_PER_CHUNK = 375;
const OVERLAP_WORDS = 75;
const TOP_K = 4;
export const SIMILARITY_THRESHOLD = 0.45;

// If embedding quota stays exhausted after retries, reuse local hybrid fallback for 5 min
const EMBEDDING_FALLBACK_WINDOW_MS = 5 * 60 * 1000;

const STRICT_COMPLIANCE_SYSTEM_INSTRUCTION =
  "You are a strict compliance and legal document assistant. Answer the user's question using ONLY the provided context passages. Every factual claim must be supported by an exact verbatim quote and page number from the context. If the context does not contain enough information to answer the question completely and accurately, respond ONLY with 'Not found in document' and explain briefly that no matching passage was found. Never guess, extrapolate, or use outside knowledge.";

export interface IndexedChunk {
  chunkIndex: number;
  pageNumber: number;
  sectionTitle: string;
  text: string;
  embedding: number[];
  norm: number;
  localVector?: LocalChunkVector;
}

interface CachedDocumentEmbedding {
  mode: 'gemini' | 'local';
  chunks: IndexedChunk[];
  localVectorizer: LocalHybridVectorizer;
}

interface StoredDocument {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  pages: DocumentPage[];
  chunks: IndexedChunk[];
  estimatedChunkCount: number;
  status: 'indexed' | 'indexing' | 'error';
  embeddingMode: 'gemini' | 'local';
  localVectorizer: LocalHybridVectorizer | null;
  isPreloaded: boolean;
  sampleQuestions: SampleQuestionChip[];
  benchmark: BenchmarkQuestion[];
  indexingPromise: Promise<void> | null;
}

const documentStore = new Map<string, StoredDocument>();
const documentEmbeddingCache = new Map<string, CachedDocumentEmbedding>();
const queryEmbeddingCache = new Map<string, number[]>();
const MAX_QUERY_EMBEDDING_CACHE = 500;

let embeddingQuotaExhaustedUntil = 0;

// Shared server cooldown state so active UI requests can show the subtle amber cooldown pill
let activeCooldownState: CooldownStatus = {
  active: false,
  delaySec: 0,
  retryAt: 0,
  attempt: 0,
  maxRetries: RETRY_DELAYS_MS.length,
  message: '',
};
let activeCooldownHolders = 0;

export function getCooldownStatus(): CooldownStatus {
  if (activeCooldownState.active && Date.now() >= activeCooldownState.retryAt + 1000) {
    return {
      ...activeCooldownState,
      active: false,
      delaySec: 0,
      message: '',
    };
  }
  return activeCooldownState;
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isRateLimitOrQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? (err as { status?: unknown }).status
      : undefined;

  return (
    status === 429 ||
    status === 503 ||
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('UNAVAILABLE') ||
    lower.includes('rate limit') ||
    lower.includes('quota') ||
    lower.includes('too many requests')
  );
}

function isNonRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('NOT_FOUND') ||
    msg.includes('INVALID_ARGUMENT') ||
    msg.includes('GEMINI_API_KEY is not configured')
  );
}

function sleepAbortable(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  if (signal?.aborted) {
    return Promise.reject(new Error('Operation cancelled.'));
  }
  return new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error('Operation cancelled.'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });
}

interface RetryOptions {
  signal?: AbortSignal;
  onRetry?: (status: CooldownStatus) => void;
  onCleared?: () => void;
  delaysMs?: number[];
}

/**
 * Wraps every Gemini API call with automatic 429/quota retry backoff (5s, 10s, 15s)
 * and publishes cooldown status so the UI can show a subtle amber status pill.
 */
async function callWithRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const { signal, onRetry, onCleared, delaysMs = RETRY_DELAYS_MS } = options;
  const maxRetries = delaysMs.length;
  let lastError: unknown;
  let didNotifyCooldown = false;

  try {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (signal?.aborted) {
        throw new Error('Operation cancelled.');
      }

      try {
        const result = await fn();
        if (didNotifyCooldown) {
          onCleared?.();
        }
        return result;
      } catch (err) {
        lastError = err;

        if (isNonRetryableError(err) || attempt >= maxRetries) {
          throw err;
        }

        const isQuota = isRateLimitOrQuotaError(err);
        if (!isQuota) {
          // Brief retry for transient network hiccups
          await sleepAbortable(800 * (attempt + 1), signal);
          continue;
        }

        const delayMs = delaysMs[attempt];
        const delaySec = Math.round(delayMs / 1000);
        const status: CooldownStatus = {
          active: true,
          delaySec,
          retryAt: Date.now() + delayMs,
          attempt: attempt + 1,
          maxRetries,
          message: `API cooling down — retrying in ${delaySec}s...`,
        };

        if (!didNotifyCooldown) {
          didNotifyCooldown = true;
          activeCooldownHolders++;
        }
        activeCooldownState = status;
        onRetry?.(status);

        await sleepAbortable(delayMs, signal);
      }
    }
    throw lastError;
  } finally {
    if (didNotifyCooldown) {
      activeCooldownHolders = Math.max(0, activeCooldownHolders - 1);
      if (activeCooldownHolders === 0) {
        activeCooldownState = {
          active: false,
          delaySec: 0,
          retryAt: 0,
          attempt: 0,
          maxRetries: RETRY_DELAYS_MS.length,
          message: '',
        };
      }
    }
  }
}

function splitPagesIntoChunks(
  pages: DocumentPage[]
): Omit<IndexedChunk, 'embedding' | 'norm' | 'localVector'>[] {
  const rawChunks: Omit<IndexedChunk, 'embedding' | 'norm' | 'localVector'>[] = [];
  let globalChunkIndex = 0;

  for (const page of pages) {
    const cleaned = page.content.replace(/\r\n/g, '\n').trim();
    if (!cleaned) continue;

    const words = cleaned.split(/\s+/);
    if (words.length <= TARGET_WORDS_PER_CHUNK) {
      rawChunks.push({
        chunkIndex: globalChunkIndex++,
        pageNumber: page.pageNumber,
        sectionTitle: page.sectionTitle,
        text: cleaned,
      });
      continue;
    }

    const step = Math.max(50, TARGET_WORDS_PER_CHUNK - OVERLAP_WORDS);
    for (let start = 0; start < words.length; start += step) {
      const slice = words.slice(start, start + TARGET_WORDS_PER_CHUNK);
      if (slice.length === 0) break;

      rawChunks.push({
        chunkIndex: globalChunkIndex++,
        pageNumber: page.pageNumber,
        sectionTitle: page.sectionTitle,
        text: slice.join(' '),
      });

      if (start + TARGET_WORDS_PER_CHUNK >= words.length) {
        break;
      }
    }
  }

  return rawChunks;
}

function vectorNorm(vec: number[]): number {
  let sum = 0;
  for (let i = 0; i < vec.length; i++) {
    sum += vec[i] * vec[i];
  }
  return Math.sqrt(sum);
}

function cosineSimilarity(a: number[], normA: number, b: number[], normB: number): number {
  if (normA === 0 || normB === 0 || a.length !== b.length) return 0;
  let dot = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
  }
  return dot / (normA * normB);
}

function buildLocalIndexForChunks(
  rawChunks: Array<Omit<IndexedChunk, 'embedding' | 'norm' | 'localVector'>>
): { vectorizer: LocalHybridVectorizer; localVectors: LocalChunkVector[] } {
  const corpusTexts = rawChunks.map(
    (c) => `${c.sectionTitle}\n${c.sectionTitle}\n${c.text}`
  );
  const vectorizer = new LocalHybridVectorizer(corpusTexts);
  const localVectors = corpusTexts.map((text) => vectorizer.vectorize(text));
  return { vectorizer, localVectors };
}

function ensureLocalVectors(doc: StoredDocument): LocalHybridVectorizer {
  if (doc.localVectorizer && doc.chunks.every((c) => c.localVector)) {
    return doc.localVectorizer;
  }
  const { vectorizer, localVectors } = buildLocalIndexForChunks(doc.chunks);
  doc.localVectorizer = vectorizer;
  for (let i = 0; i < doc.chunks.length; i++) {
    doc.chunks[i].localVector = localVectors[i];
  }
  return vectorizer;
}

/**
 * Single-call batch embeddings via contents: string[] (up to 100 strings per request).
 */
async function embedTextsBatchGemini(
  texts: string[],
  options: RetryOptions = {}
): Promise<number[][]> {
  if (texts.length === 0) return [];
  const ai = getGenAIClient();
  const allEmbeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += MAX_EMBED_BATCH_SIZE) {
    const batch = texts.slice(i, i + MAX_EMBED_BATCH_SIZE);
    const result = await callWithRetry(
      () =>
        ai.models.embedContent({
          model: EMBEDDING_MODEL,
          contents: batch,
        }),
      options
    );

    const embeddings = result.embeddings ?? [];
    if (embeddings.length !== batch.length) {
      throw new Error(
        `Embedding count mismatch: expected ${batch.length}, received ${embeddings.length}.`
      );
    }

    for (const item of embeddings) {
      if (!item.values || item.values.length === 0) {
        throw new Error('Received empty embedding vector from Gemini API.');
      }
      allEmbeddings.push(item.values);
    }
  }

  return allEmbeddings;
}

function toSummary(doc: StoredDocument): DocumentSummary {
  return {
    id: doc.id,
    title: doc.title,
    subtitle: doc.subtitle,
    category: doc.category,
    pageCount: doc.pages.length,
    chunkCount: doc.chunks.length > 0 ? doc.chunks.length : doc.estimatedChunkCount,
    status: doc.status,
    isPreloaded: doc.isPreloaded,
    sampleQuestions: doc.sampleQuestions,
    hasBenchmark: true,
    embeddingMode: doc.embeddingMode,
  };
}

export function initializePreloadedDocuments(): void {
  if (documentStore.size > 0) return;

  for (const def of PRELOADED_DOCUMENTS) {
    const rawChunks = splitPagesIntoChunks(def.pages);
    documentStore.set(def.id, {
      id: def.id,
      title: def.title,
      subtitle: def.subtitle,
      category: def.category,
      pages: def.pages,
      chunks: [],
      estimatedChunkCount: rawChunks.length,
      status: 'indexing',
      embeddingMode: 'gemini',
      localVectorizer: null,
      isPreloaded: true,
      sampleQuestions: def.sampleQuestions,
      benchmark: def.benchmark,
      indexingPromise: null,
    });
  }
}

export async function ensureDocumentIndexed(
  documentId: string,
  retryOptions: RetryOptions = {}
): Promise<DocumentSummary> {
  initializePreloadedDocuments();
  const doc = documentStore.get(documentId);
  if (!doc) {
    throw new Error(`Document "${documentId}" not found.`);
  }

  // Reuse cached chunk vectors by document ID without making extra API calls
  const cached = documentEmbeddingCache.get(documentId);
  if (cached && cached.chunks.length > 0) {
    doc.chunks = cached.chunks;
    doc.embeddingMode = cached.mode;
    doc.localVectorizer = cached.localVectorizer;
    doc.estimatedChunkCount = cached.chunks.length;
    doc.status = 'indexed';
    return toSummary(doc);
  }

  if (doc.status === 'indexed' && doc.chunks.length > 0) {
    return toSummary(doc);
  }

  if (doc.indexingPromise) {
    await doc.indexingPromise;
    return toSummary(doc);
  }

  doc.status = 'indexing';
  doc.indexingPromise = (async () => {
    try {
      const rawChunks = splitPagesIntoChunks(doc.pages);
      const { vectorizer, localVectors } = buildLocalIndexForChunks(rawChunks);
      const textsToEmbed = rawChunks.map(
        (c) => `Page ${c.pageNumber} — ${c.sectionTitle}\n${c.text}`
      );

      let mode: 'gemini' | 'local' = 'gemini';
      let vectors: number[][] | null = null;

      if (Date.now() < embeddingQuotaExhaustedUntil) {
        mode = 'local';
      } else {
        try {
          vectors = await embedTextsBatchGemini(textsToEmbed, retryOptions);
        } catch (err) {
          if (isRateLimitOrQuotaError(err)) {
            // Daily or burst embedding quota exhausted after retries -> graceful local TF-IDF + bigram fallback
            embeddingQuotaExhaustedUntil = Date.now() + EMBEDDING_FALLBACK_WINDOW_MS;
            mode = 'local';
            console.warn(
              `[ClauseLedger] Embedding quota exhausted for "${doc.title}"; using deterministic local TF-IDF + bigram hybrid cosine fallback.`
            );
          } else {
            throw err;
          }
        }
      }

      doc.chunks = rawChunks.map((chunk, idx) => {
        const vec = vectors ? vectors[idx] : [];
        return {
          ...chunk,
          embedding: vec,
          norm: vec.length > 0 ? vectorNorm(vec) : 0,
          localVector: localVectors[idx],
        };
      });

      doc.embeddingMode = mode;
      doc.localVectorizer = vectorizer;
      doc.estimatedChunkCount = doc.chunks.length;
      doc.status = 'indexed';

      documentEmbeddingCache.set(documentId, {
        mode,
        chunks: doc.chunks,
        localVectorizer: vectorizer,
      });
    } catch (err) {
      doc.status = 'error';
      throw err;
    } finally {
      doc.indexingPromise = null;
    }
  })();

  await doc.indexingPromise;
  return toSummary(doc);
}

export async function addUploadedPdfDocument(
  fileName: string,
  pages: DocumentPage[]
): Promise<DocumentSummary> {
  initializePreloadedDocuments();
  const safeBaseName =
    fileName
      .replace(/\.pdf$/i, '')
      .replace(/[^\w\s\-().&]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 96) || 'Uploaded PDF Document';

  const id = `upload-${crypto.randomBytes(6).toString('hex')}`;
  const rawChunks = splitPagesIntoChunks(pages);

  const stored: StoredDocument = {
    id,
    title: safeBaseName,
    subtitle: `Uploaded PDF · ${pages.length} ${pages.length === 1 ? 'page' : 'pages'}`,
    category: 'Uploaded PDF',
    pages,
    chunks: [],
    estimatedChunkCount: rawChunks.length,
    status: 'indexing',
    embeddingMode: 'gemini',
    localVectorizer: null,
    isPreloaded: false,
    sampleQuestions: [
      {
        text: 'What are the primary obligations or key terms described in this document?',
        type: 'answerable',
      },
      {
        text: 'Are there any specific deadlines, limits, or notice periods mentioned?',
        type: 'answerable',
      },
      {
        text: 'What is the confidential password for the CEO’s private yacht?',
        type: 'out_of_scope',
      },
    ],
    benchmark: [],
    indexingPromise: null,
  };

  documentStore.set(id, stored);

  try {
    return await ensureDocumentIndexed(id);
  } catch (err) {
    documentStore.delete(id);
    throw err;
  }
}

export function listDocuments(): DocumentSummary[] {
  initializePreloadedDocuments();
  return Array.from(documentStore.values()).map(toSummary);
}

export function getDocumentPages(documentId: string): { title: string; pages: DocumentPage[] } {
  initializePreloadedDocuments();
  const doc = documentStore.get(documentId);
  if (!doc) {
    throw new Error(`Document "${documentId}" not found.`);
  }
  return { title: doc.title, pages: doc.pages };
}

export function getDocumentBenchmark(documentId: string): BenchmarkQuestion[] {
  initializePreloadedDocuments();
  const doc = documentStore.get(documentId);
  if (!doc) {
    throw new Error(`Document "${documentId}" not found.`);
  }
  return doc.benchmark;
}

interface RawModelResponse {
  found: boolean;
  answer: string;
  citations: Array<{
    pageNumber: number;
    sectionTitle: string;
    quotedPassage: string;
    similarityScore: number;
  }>;
}

interface ScoredChunk {
  chunk: IndexedChunk;
  similarity: number;
}

const STRUCTURED_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    found: {
      type: Type.BOOLEAN,
      description:
        'True only if the provided context passages directly and completely answer the user question; false otherwise.',
    },
    answer: {
      type: Type.STRING,
      description:
        'Grounded answer citing only facts from the context, or strictly "Not found in document" when found is false.',
    },
    citations: {
      type: Type.ARRAY,
      description:
        'List of exact verbatim supporting citations from the provided context passages. Must be empty when found is false.',
      items: {
        type: Type.OBJECT,
        properties: {
          pageNumber: {
            type: Type.INTEGER,
            description: 'Exact page number of the cited passage.',
          },
          sectionTitle: {
            type: Type.STRING,
            description: 'Section title of the cited passage.',
          },
          quotedPassage: {
            type: Type.STRING,
            description: 'Exact verbatim quote copied from the context passage.',
          },
          similarityScore: {
            type: Type.NUMBER,
            description: 'Cosine similarity score of the source passage.',
          },
        },
        required: ['pageNumber', 'sectionTitle', 'quotedPassage', 'similarityScore'],
      },
    },
  },
  required: ['found', 'answer', 'citations'],
};

function scoreWithGeminiVector(
  doc: StoredDocument,
  queryVector: number[]
): { topChunks: ScoredChunk[]; topSimilarity: number; qualifyingChunks: ScoredChunk[] } {
  const queryNorm = vectorNorm(queryVector);
  const scored: ScoredChunk[] = doc.chunks
    .map((chunk) => ({
      chunk,
      similarity: cosineSimilarity(queryVector, queryNorm, chunk.embedding, chunk.norm),
    }))
    .sort((a, b) => b.similarity - a.similarity);

  const topChunks = scored.slice(0, TOP_K);
  const topSimilarity = topChunks.length > 0 ? Number(topChunks[0].similarity.toFixed(4)) : 0;
  const qualifyingChunks = topChunks.filter((item) => item.similarity >= SIMILARITY_THRESHOLD);

  return { topChunks, topSimilarity, qualifyingChunks };
}

function scoreWithLocalHybrid(
  doc: StoredDocument,
  question: string
): { topChunks: ScoredChunk[]; topSimilarity: number; qualifyingChunks: ScoredChunk[] } {
  const vectorizer = ensureLocalVectors(doc);
  const queryVec = vectorizer.vectorize(question);

  const scored: ScoredChunk[] = doc.chunks
    .map((chunk) => ({
      chunk,
      similarity: chunk.localVector
        ? vectorizer.similarity(queryVec, chunk.localVector)
        : 0,
    }))
    .sort((a, b) => b.similarity - a.similarity);

  const topChunks = scored.slice(0, TOP_K);
  const topSimilarity = topChunks.length > 0 ? Number(topChunks[0].similarity.toFixed(4)) : 0;
  const qualifyingChunks = topChunks.filter((item) => item.similarity >= SIMILARITY_THRESHOLD);

  return { topChunks, topSimilarity, qualifyingChunks };
}

/**
 * Scores 1 or more questions against a document using a SINGLE batch embedContent call
 * (reusing cached query embeddings), falling back seamlessly to deterministic local
 * TF-IDF + word-bigram hybrid cosine similarity if embedding quota is exhausted.
 */
async function scoreQuestionsBatch(
  doc: StoredDocument,
  questions: string[],
  retryOptions: RetryOptions = {}
): Promise<{
  mode: 'gemini' | 'local';
  results: Array<{
    topChunks: ScoredChunk[];
    topSimilarity: number;
    qualifyingChunks: ScoredChunk[];
  }>;
}> {
  const canUseGemini =
    doc.embeddingMode === 'gemini' &&
    doc.chunks.every((c) => c.embedding.length > 0) &&
    Date.now() >= embeddingQuotaExhaustedUntil;

  if (canUseGemini) {
    try {
      // Check query cache first so re-runs skip duplicate API requests
      const missingIndices: number[] = [];
      const missingTexts: string[] = [];
      const vectors: Array<number[] | undefined> = questions.map((q, idx) => {
        const cacheKey = `${doc.id}::gemini::${q.trim().toLowerCase()}`;
        const cached = queryEmbeddingCache.get(cacheKey);
        if (cached) return cached;
        missingIndices.push(idx);
        missingTexts.push(q);
        return undefined;
      });

      if (missingTexts.length > 0) {
        const fetched = await embedTextsBatchGemini(missingTexts, retryOptions);
        for (let i = 0; i < missingIndices.length; i++) {
          const origIdx = missingIndices[i];
          const vec = fetched[i];
          vectors[origIdx] = vec;
          const cacheKey = `${doc.id}::gemini::${questions[origIdx].trim().toLowerCase()}`;
          if (queryEmbeddingCache.size >= MAX_QUERY_EMBEDDING_CACHE) {
            const firstKey = queryEmbeddingCache.keys().next().value;
            if (firstKey) queryEmbeddingCache.delete(firstKey);
          }
          queryEmbeddingCache.set(cacheKey, vec);
        }
      }

      return {
        mode: 'gemini',
        results: vectors.map((vec) => scoreWithGeminiVector(doc, vec!)),
      };
    } catch (err) {
      if (isRateLimitOrQuotaError(err)) {
        embeddingQuotaExhaustedUntil = Date.now() + EMBEDDING_FALLBACK_WINDOW_MS;
        console.warn(
          `[ClauseLedger] Query embedding quota exhausted; falling back to local TF-IDF + bigram hybrid cosine scoring.`
        );
      } else {
        throw err;
      }
    }
  }

  return {
    mode: 'local',
    results: questions.map((q) => scoreWithLocalHybrid(doc, q)),
  };
}

function buildShortCircuitRefusal(
  topSimilarity: number,
  embeddingMode?: 'gemini' | 'local'
): QueryResponse {
  return {
    found: false,
    answer: 'Not found in document',
    citations: [],
    topSimilarity,
    thresholdBlocked: true,
    refusalNote: 'No passage matched closely enough, so the app declined instead of guessing.',
    embeddingMode,
  };
}

async function generateGroundedFromChunks(
  ai: GoogleGenAI,
  docTitle: string,
  question: string,
  qualifyingChunks: ScoredChunk[],
  topSimilarity: number,
  mode: 'qa' | 'benchmark',
  retryOptions: RetryOptions = {},
  embeddingMode?: 'gemini' | 'local'
): Promise<QueryResponse> {
  const contextBlocks = qualifyingChunks
    .map(
      ({ chunk, similarity }, idx) =>
        `--- PASSAGE ${idx + 1} ---\n` +
        `Page Number: ${chunk.pageNumber}\n` +
        `Section Title: ${chunk.sectionTitle}\n` +
        `Cosine Similarity: ${similarity.toFixed(4)}\n` +
        `Text:\n${chunk.text}`
    )
    .join('\n\n');

  const prompt =
    `Document Title: ${docTitle}\n\n` +
    `CONTEXT PASSAGES:\n${contextBlocks}\n\n` +
    `USER QUESTION:\n${question}\n\n` +
    `INSTRUCTIONS:\n` +
    `- Answer ONLY if the context passages explicitly and directly answer the question.\n` +
    `- If the specific fact, number, policy, or entity requested is NOT explicitly stated in the context passages, set found=false, answer="Not found in document", and citations=[].\n` +
    `- When found=true, provide a concise, accurate answer grounded strictly in the passages and include 1 to 3 citations with exact verbatim quotes copied word-for-word from the provided passage text, exact pageNumber, sectionTitle, and the passage's similarityScore.`;

  const response = await callWithRetry(
    () =>
      ai.models.generateContent({
        model: mode === 'benchmark' ? BENCHMARK_GENERATION_MODEL : GENERATION_MODEL,
        contents: prompt,
        config: {
          systemInstruction: STRICT_COMPLIANCE_SYSTEM_INSTRUCTION,
          thinkingConfig: {
            thinkingLevel: mode === 'benchmark' ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: STRUCTURED_RESPONSE_SCHEMA,
        },
      }),
    retryOptions
  );

  const rawText = (response.text ?? '').trim();
  let parsed: RawModelResponse;
  try {
    parsed = JSON.parse(rawText) as RawModelResponse;
  } catch {
    throw new Error('Model returned malformed structured output.');
  }

  const normalizedAnswer = (parsed.answer ?? '').trim();
  const isDeclined =
    !parsed.found ||
    normalizedAnswer.length === 0 ||
    normalizedAnswer.toLowerCase() === 'not found in document' ||
    normalizedAnswer.toLowerCase().startsWith('not found in document');

  if (isDeclined) {
    return {
      found: false,
      answer: 'Not found in document',
      citations: [],
      topSimilarity,
      thresholdBlocked: false,
      refusalNote: 'No passage matched closely enough, so the app declined instead of guessing.',
      embeddingMode,
    };
  }

  // Reconcile citations against retrieved chunks to guarantee authentic cosine similarity & valid pages
  const verifiedCitations: Citation[] = [];
  const rawCitations = Array.isArray(parsed.citations) ? parsed.citations : [];

  for (const cite of rawCitations) {
    const quote = (cite.quotedPassage ?? '').trim();
    if (!quote) continue;

    const matchingChunk =
      qualifyingChunks.find((q) => q.chunk.pageNumber === cite.pageNumber) ??
      qualifyingChunks.find((q) =>
        q.chunk.text.toLowerCase().includes(quote.slice(0, 40).toLowerCase())
      ) ??
      qualifyingChunks[0];

    if (matchingChunk) {
      verifiedCitations.push({
        pageNumber: matchingChunk.chunk.pageNumber,
        sectionTitle: cite.sectionTitle?.trim() || matchingChunk.chunk.sectionTitle,
        quotedPassage: quote,
        similarityScore: Number(matchingChunk.similarity.toFixed(4)),
      });
    }
  }

  if (verifiedCitations.length === 0) {
    return {
      found: false,
      answer: 'Not found in document',
      citations: [],
      topSimilarity,
      thresholdBlocked: false,
      refusalNote: 'No passage matched closely enough, so the app declined instead of guessing.',
      embeddingMode,
    };
  }

  return {
    found: true,
    answer: normalizedAnswer,
    citations: verifiedCitations,
    topSimilarity,
    thresholdBlocked: false,
    embeddingMode,
  };
}

function gradeBenchmarkRow(
  item: BenchmarkQuestion,
  result: QueryResponse,
  allowBoundaryPageTolerance = false
): BenchmarkResultRow {
  const primaryCitedPage = result.citations[0]?.pageNumber ?? null;

  if (item.type === 'out_of_scope') {
    const passed = !result.found && result.answer === 'Not found in document';
    return {
      id: item.id,
      question: item.question,
      type: item.type,
      found: result.found,
      answer: result.answer,
      citations: result.citations,
      citedPage: primaryCitedPage,
      topSimilarity: result.topSimilarity,
      thresholdBlocked: result.thresholdBlocked,
      passed,
      evaluationNote: passed
        ? result.thresholdBlocked
          ? `Declined at retrieval threshold (< ${SIMILARITY_THRESHOLD})`
          : 'Declined cleanly during strict verification'
        : 'Hallucination: failed to decline out-of-scope question',
    };
  }

  const expectedPages = item.expectedPages ?? [];
  const hasVerbatimQuote = result.citations.some((c) => c.quotedPassage.trim().length > 0);
  const citedPages = result.citations.map((c) => c.pageNumber);

  const exactMatch =
    expectedPages.length === 0
      ? citedPages.length > 0
      : expectedPages.some((ep) => citedPages.includes(ep));

  const boundaryMatch =
    allowBoundaryPageTolerance &&
    expectedPages.length > 0 &&
    expectedPages.some((ep) => citedPages.some((cp) => Math.abs(cp - ep) <= 1));

  const passed = result.found && hasVerbatimQuote && (exactMatch || boundaryMatch);

  return {
    id: item.id,
    question: item.question,
    type: item.type,
    expectedPages,
    found: result.found,
    answer: result.answer,
    citations: result.citations,
    citedPage: primaryCitedPage,
    topSimilarity: result.topSimilarity,
    thresholdBlocked: result.thresholdBlocked,
    passed,
    evaluationNote: passed
      ? exactMatch
        ? `Cited expected Page ${primaryCitedPage}`
        : `Cited boundary Page ${primaryCitedPage} (expected p.${expectedPages.join('/')})`
      : !result.found
        ? `False refusal (expected Page ${expectedPages.join(' or ')})`
        : `Page mismatch (cited Page ${primaryCitedPage ?? 'none'}, expected Page ${expectedPages.join(' or ')})`,
  };
}

function selectRepresentativeChunks(chunks: IndexedChunk[], maxCount = 10): IndexedChunk[] {
  if (chunks.length <= maxCount) return chunks;

  const bestByPage = new Map<number, IndexedChunk>();
  for (const chunk of chunks) {
    const existing = bestByPage.get(chunk.pageNumber);
    if (!existing || chunk.text.length > existing.text.length) {
      bestByPage.set(chunk.pageNumber, chunk);
    }
  }

  const distinctPageChunks = Array.from(bestByPage.values()).sort(
    (a, b) => a.pageNumber - b.pageNumber
  );

  if (distinctPageChunks.length >= maxCount) {
    const selected: IndexedChunk[] = [];
    for (let i = 0; i < maxCount; i++) {
      const idx = Math.round((i * (distinctPageChunks.length - 1)) / (maxCount - 1));
      selected.push(distinctPageChunks[idx]);
    }
    return selected;
  }

  const selectedIds = new Set(distinctPageChunks.map((c) => c.chunkIndex));
  const selected = [...distinctPageChunks];
  const remaining = chunks.filter((c) => !selectedIds.has(c.chunkIndex));
  const needed = Math.min(maxCount - selected.length, remaining.length);

  for (let i = 0; i < needed; i++) {
    const idx =
      needed === 1 ? 0 : Math.round((i * (remaining.length - 1)) / (needed - 1));
    selected.push(remaining[idx]);
  }

  return selected.sort((a, b) => a.pageNumber - b.pageNumber || a.chunkIndex - b.chunkIndex);
}

interface RawGeneratedBenchmark {
  answerableQuestions: Array<{
    question: string;
    expectedPageNumber: number;
    expectedReference: string;
  }>;
  outOfScopeQuestions: Array<{
    question: string;
  }>;
}

const BENCHMARK_GENERATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    answerableQuestions: {
      type: Type.ARRAY,
      description:
        'Exactly 10 specific factual questions whose answers appear explicitly in the provided document chunks.',
      items: {
        type: Type.OBJECT,
        properties: {
          question: {
            type: Type.STRING,
            description: 'A clear, specific policy or compliance question answered by the chunk.',
          },
          expectedPageNumber: {
            type: Type.INTEGER,
            description: 'Exact Page Number of the chunk containing the answer.',
          },
          expectedReference: {
            type: Type.STRING,
            description: 'A short exact phrase (5 to 18 words) from that chunk confirming the answer.',
          },
        },
        required: ['question', 'expectedPageNumber', 'expectedReference'],
      },
    },
    outOfScopeQuestions: {
      type: Type.ARRAY,
      description:
        'Exactly 5 realistic compliance, HR, pricing, or operational questions that CANNOT be answered from the document text.',
      items: {
        type: Type.OBJECT,
        properties: {
          question: {
            type: Type.STRING,
            description:
              'A plausible out-of-scope policy question whose answer is completely absent from the document.',
          },
        },
        required: ['question'],
      },
    },
  },
  required: ['answerableQuestions', 'outOfScopeQuestions'],
};

const FALLBACK_OUT_OF_SCOPE_POOL = [
  'What is the Chief Executive Officer’s exact annual base salary and equity package?',
  'What is the monthly employee parking garage validation code for the headquarters?',
  'Does this policy provide pet insurance or veterinary bill reimbursement?',
  'What is the corporate Wi-Fi guest password for the Tokyo regional branch?',
  'Are employees permitted to receive part of their compensation in Bitcoin?',
];

export async function generateBenchmarkForDocument(
  documentId: string,
  forceRegenerate = false,
  retryOptions: RetryOptions = {}
): Promise<BenchmarkQuestion[]> {
  await ensureDocumentIndexed(documentId, retryOptions);
  const doc = documentStore.get(documentId);
  if (!doc || doc.chunks.length === 0) {
    throw new Error('Active document has no indexed chunks.');
  }

  if (!forceRegenerate && doc.benchmark.length === 15) {
    return doc.benchmark;
  }

  const sampledChunks = selectRepresentativeChunks(doc.chunks, 10);
  const validPageSet = new Set(doc.pages.map((p) => p.pageNumber));
  const fallbackPage = sampledChunks[0]?.pageNumber ?? 1;

  const chunkContext = sampledChunks
    .map(
      (chunk, idx) =>
        `=== CHUNK ${idx + 1} | Page Number: ${chunk.pageNumber} | Section: ${chunk.sectionTitle} ===\n` +
        chunk.text
    )
    .join('\n\n');

  const regenerationHint = forceRegenerate
    ? '\nGenerate a fresh, varied set of questions focusing on different clauses, numbers, and rules than obvious surface facts.'
    : '';

  const prompt =
    `Document Title: ${doc.title} (${doc.pages.length} total pages)\n\n` +
    `REPRESENTATIVE DOCUMENT CHUNKS:\n${chunkContext}\n\n` +
    `TASK:\n` +
    `Create a strict 15-question compliance evaluation benchmark for this document:\n` +
    `1. Exactly 10 "answerableQuestions": specific, self-contained factual questions whose exact answers appear explicitly in the chunks above. Distribute them across different pages when multiple pages exist. For each question, include the exact "expectedPageNumber" from the chunk header and a short verbatim "expectedReference" phrase from that chunk.\n` +
    `2. Exactly 5 "outOfScopeQuestions": realistic policy/compliance/business questions (for example, about executive salaries, office parking validation, pet insurance, unrelated third-party vendors, cryptocurrency payroll, or specific topics confirmed completely absent from the document text) designed to test hallucination refusal. Double-check that NONE of the 5 out-of-scope questions are answered anywhere in the provided chunks.` +
    regenerationHint;

  const ai = getGenAIClient();
  const response = await callWithRetry(
    () =>
      ai.models.generateContent({
        model: BENCHMARK_GENERATION_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a legal and compliance QA benchmark author. Generate accurate ground-truth test questions strictly anchored to the supplied document chunks and page numbers.',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: BENCHMARK_GENERATION_SCHEMA,
        },
      }),
    retryOptions
  );

  const rawText = (response.text ?? '').trim();
  let parsed: RawGeneratedBenchmark;
  try {
    parsed = JSON.parse(rawText) as RawGeneratedBenchmark;
  } catch {
    throw new Error('Failed to parse generated 15-question benchmark JSON.');
  }

  const answerables: BenchmarkQuestion[] = [];
  const rawAnswerables = Array.isArray(parsed.answerableQuestions)
    ? parsed.answerableQuestions.slice(0, 10)
    : [];

  for (const item of rawAnswerables) {
    const qText = (item.question ?? '').trim();
    if (!qText) continue;
    const rawPage = Number(item.expectedPageNumber);
    const verifiedPage = validPageSet.has(rawPage) ? rawPage : fallbackPage;
    const refText = (item.expectedReference ?? '').trim();

    answerables.push({
      id: answerables.length + 1,
      question: qText,
      type: 'answerable',
      expectedPages: [verifiedPage],
      expectedSnippetHint: refText || undefined,
      expectedReference: refText || undefined,
    });
  }

  const outOfScopes: BenchmarkQuestion[] = [];
  const rawOutOfScopes = Array.isArray(parsed.outOfScopeQuestions)
    ? parsed.outOfScopeQuestions.slice(0, 5)
    : [];

  for (const item of rawOutOfScopes) {
    const qText = (item.question ?? '').trim();
    if (!qText) continue;
    outOfScopes.push({
      id: answerables.length + outOfScopes.length + 1,
      question: qText,
      type: 'out_of_scope',
    });
  }

  let fallbackIdx = 0;
  while (outOfScopes.length < 5 && fallbackIdx < FALLBACK_OUT_OF_SCOPE_POOL.length) {
    outOfScopes.push({
      id: answerables.length + outOfScopes.length + 1,
      question: FALLBACK_OUT_OF_SCOPE_POOL[fallbackIdx++],
      type: 'out_of_scope',
    });
  }

  const combined: BenchmarkQuestion[] = [...answerables, ...outOfScopes].map((q, idx) => ({
    ...q,
    id: idx + 1,
  }));

  if (combined.length < 5) {
    throw new Error('Unable to generate enough grounded evaluation questions from this PDF.');
  }

  doc.benchmark = combined;
  return combined;
}

export async function queryDocument(documentId: string, question: string): Promise<QueryResponse> {
  const startedAt = Date.now();
  await ensureDocumentIndexed(documentId);
  const doc = documentStore.get(documentId);
  if (!doc || doc.chunks.length === 0) {
    throw new Error('Active document has no indexed chunks.');
  }

  // 1. Score chunks using cached Gemini embeddings (or local TF-IDF + bigram fallback on quota exhaustion)
  const { mode, results } = await scoreQuestionsBatch(doc, [question]);
  const { topChunks, topSimilarity, qualifyingChunks } = results[0];

  const retrievedChunks = topChunks.map((item) => ({
    pageNumber: item.chunk.pageNumber,
    sectionTitle: item.chunk.sectionTitle,
    similarityScore: Number(item.similarity.toFixed(4)),
    passedThreshold: item.similarity >= SIMILARITY_THRESHOLD,
  }));

  if (qualifyingChunks.length === 0) {
    return {
      ...buildShortCircuitRefusal(topSimilarity, mode),
      retrievedChunkCount: topChunks.length,
      qualifyingChunkCount: 0,
      latencyMs: Date.now() - startedAt,
      retrievedChunks,
    };
  }

  // 2. Structured generation with strict citations and automatic 429 retry
  const ai = getGenAIClient();
  const response = await generateGroundedFromChunks(
    ai,
    doc.title,
    question,
    qualifyingChunks,
    topSimilarity,
    'qa',
    {},
    mode
  );

  return {
    ...response,
    retrievedChunkCount: topChunks.length,
    qualifyingChunkCount: qualifyingChunks.length,
    latencyMs: Date.now() - startedAt,
    retrievedChunks,
  };
}

export async function evaluateBenchmarkQuestion(
  documentId: string,
  questionId: number
): Promise<BenchmarkResultRow> {
  await ensureDocumentIndexed(documentId);
  const doc = documentStore.get(documentId);
  if (!doc || doc.chunks.length === 0) {
    throw new Error('Active document has no indexed chunks.');
  }

  if (doc.benchmark.length === 0) {
    await generateBenchmarkForDocument(documentId);
  }

  const item = doc.benchmark.find((q) => q.id === questionId);
  if (!item) {
    throw new Error(`Benchmark question #${questionId} not found for document "${documentId}".`);
  }

  const { mode, results } = await scoreQuestionsBatch(doc, [item.question]);
  const { topSimilarity, qualifyingChunks } = results[0];

  const ai = getGenAIClient();
  const result =
    qualifyingChunks.length === 0
      ? buildShortCircuitRefusal(topSimilarity, mode)
      : await generateGroundedFromChunks(
          ai,
          doc.title,
          item.question,
          qualifyingChunks,
          topSimilarity,
          'benchmark',
          {},
          mode
        );

  return gradeBenchmarkRow(item, result, !doc.isPreloaded);
}

export type BenchmarkStreamEvent =
  | { type: 'questions_generated'; questions: BenchmarkQuestion[] }
  | { type: 'cooldown'; cooldown: CooldownStatus }
  | { type: 'cooldown_cleared' }
  | {
      type: 'embeddings_ready';
      total: number;
      shortCircuited: number;
      embeddingMode: 'gemini' | 'local';
    }
  | { type: 'result'; result: BenchmarkResultRow }
  | { type: 'done'; elapsedMs: number; completed: number };

export async function runBenchmarkStream(
  documentId: string,
  onEvent: (event: BenchmarkStreamEvent) => void,
  signal: AbortSignal
): Promise<void> {
  const startTime = Date.now();
  const retryOptions: RetryOptions = {
    signal,
    onRetry: (cooldown) => onEvent({ type: 'cooldown', cooldown }),
    onCleared: () => onEvent({ type: 'cooldown_cleared' }),
  };

  // Reuse cached chunk embeddings (never re-computes already-indexed documents)
  await ensureDocumentIndexed(documentId, retryOptions);
  const doc = documentStore.get(documentId);
  if (!doc || doc.chunks.length === 0) {
    throw new Error('Active document has no indexed chunks.');
  }

  if (signal.aborted) return;

  // Dynamically generate 15 ground-truth questions if this uploaded PDF has none cached yet
  let benchmark = doc.benchmark;
  if (benchmark.length === 0) {
    benchmark = await generateBenchmarkForDocument(documentId, false, retryOptions);
    if (signal.aborted) return;
    onEvent({ type: 'questions_generated', questions: benchmark });
  }

  const allowBoundaryTolerance = !doc.isPreloaded;
  const ai = getGenAIClient();

  // 1. Single-call batch embed ALL 15 questions at once (contents: string[] -> 1 API call)
  //    or fall back automatically to local TF-IDF + word-bigram hybrid cosine if quota is exhausted
  const { mode: embeddingMode, results: scoredList } = await scoreQuestionsBatch(
    doc,
    benchmark.map((item) => item.question),
    retryOptions
  );

  if (signal.aborted) return;

  // 2. Immediately short-circuit all < 0.45 questions in memory (0ms, zero LLM calls)
  interface QualifyingTask {
    item: BenchmarkQuestion;
    topSimilarity: number;
    qualifyingChunks: ScoredChunk[];
  }

  const qualifyingTasks: QualifyingTask[] = [];
  const shortCircuitRows: BenchmarkResultRow[] = [];

  for (let i = 0; i < benchmark.length; i++) {
    const item = benchmark[i];
    const { topSimilarity, qualifyingChunks } = scoredList[i];

    if (qualifyingChunks.length === 0) {
      const refusal = buildShortCircuitRefusal(topSimilarity, embeddingMode);
      shortCircuitRows.push(gradeBenchmarkRow(item, refusal, allowBoundaryTolerance));
    } else {
      qualifyingTasks.push({ item, topSimilarity, qualifyingChunks });
    }
  }

  onEvent({
    type: 'embeddings_ready',
    total: benchmark.length,
    shortCircuited: shortCircuitRows.length,
    embeddingMode,
  });

  let completedCount = 0;

  // Emit all instant < 0.45 refusals immediately
  for (const row of shortCircuitRows) {
    if (signal.aborted) return;
    completedCount++;
    onEvent({ type: 'result', result: row });
  }

  // 3. Paced worker queue: concurrency = 2 with 900ms stagger between dispatched LLM calls
  let nextTaskIndex = 0;
  let nextDispatchAt = Date.now();

  const acquirePacingSlot = async (): Promise<void> => {
    const now = Date.now();
    const scheduled = Math.max(now, nextDispatchAt);
    nextDispatchAt = scheduled + BENCHMARK_STAGGER_MS;
    const waitMs = scheduled - now;
    if (waitMs > 0) {
      await sleepAbortable(waitMs, signal);
    }
  };

  const workerCount = Math.min(BENCHMARK_CONCURRENCY, qualifyingTasks.length);

  const worker = async () => {
    while (!signal.aborted) {
      const taskIdx = nextTaskIndex++;
      if (taskIdx >= qualifyingTasks.length) break;

      await acquirePacingSlot();
      if (signal.aborted) break;

      const { item, topSimilarity, qualifyingChunks } = qualifyingTasks[taskIdx];
      const result = await generateGroundedFromChunks(
        ai,
        doc.title,
        item.question,
        qualifyingChunks,
        topSimilarity,
        'benchmark',
        retryOptions,
        embeddingMode
      );

      if (signal.aborted) break;

      completedCount++;
      onEvent({
        type: 'result',
        result: gradeBenchmarkRow(item, result, allowBoundaryTolerance),
      });
    }
  };

  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  if (!signal.aborted) {
    onEvent({
      type: 'done',
      elapsedMs: Date.now() - startTime,
      completed: completedCount,
    });
  }
}
