const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are',
  'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but',
  'by', 'can', 'could', 'did', 'do', 'does', 'doing', 'down', 'during', 'each', 'few', 'for',
  'from', 'further', 'had', 'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'herself',
  'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just',
  'many', 'may', 'me', 'might', 'more', 'most', 'much', 'must', 'my', 'myself', 'no', 'nor',
  'not', 'now', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'ourselves',
  'out', 'over', 'own', 'same', 'shall', 'she', 'should', 'so', 'some', 'such', 'than', 'that',
  'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these', 'they', 'this',
  'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what',
  'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'would', 'you',
  'your', 'yours', 'yourself', 'yourselves',
  // Generic legal/question filler words that shouldn't dilute or falsely trigger matches
  'document', 'policy', 'page', 'clause', 'provision', 'state', 'stated', 'mention',
  'mentioned', 'specify', 'specified', 'provide', 'provided', 'describe', 'described', 'exact',
  'specific', 'specifically', 'explicitly', 'receive', 'eligible', 'permitted', 'allowed',
  'required', 'requirement', 'requirements', 'company', 'organization', 'using', 'use',
]);

function normalizeToken(raw: string): string {
  const token = raw.toLowerCase();
  if (token.length <= 2) return token;
  if (/^\d+$/.test(token)) return token;
  if (token.endsWith('ies') && token.length > 4) return token.slice(0, -3) + 'y';
  if (token.endsWith('ing') && token.length > 5) return token.slice(0, -3);
  if (token.endsWith('ed') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('es') && token.length > 4 && !token.endsWith('ses')) return token.slice(0, -2);
  if (token.endsWith('s') && token.length > 3 && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

export function extractDomainTokens(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9]+(?:[-'][a-z0-9]+)*/g);
  if (!matches) return [];

  const tokens: string[] = [];
  for (const raw of matches) {
    const clean = raw.replace(/^['-]+|['-]+$/g, '');
    if (!clean) continue;
    // Keep pure numbers (e.g. "401", "14", "30", "7") and words >= 2 chars
    if (clean.length < 2 && !/^\d+$/.test(clean)) continue;
    if (STOP_WORDS.has(clean)) continue;
    const stemmed = normalizeToken(clean);
    if (STOP_WORDS.has(stemmed)) continue;
    tokens.push(stemmed);
  }
  return tokens;
}

function extractFeatures(text: string): { unigrams: string[]; bigrams: string[] } {
  const unigrams = extractDomainTokens(text);
  const bigrams: string[] = [];
  for (let i = 0; i < unigrams.length - 1; i++) {
    bigrams.push(`${unigrams[i]}_${unigrams[i + 1]}`);
  }
  return { unigrams, bigrams };
}

export interface LocalChunkVector {
  weights: Map<string, number>;
  norm: number;
  unigramSet: Set<string>;
  bigramSet: Set<string>;
}

export class LocalHybridVectorizer {
  private readonly idf = new Map<string, number>();
  private readonly chunkCount: number;
  private readonly defaultIdf: number;

  constructor(chunkTexts: string[]) {
    this.chunkCount = Math.max(1, chunkTexts.length);
    const docFreq = new Map<string, number>();

    for (const text of chunkTexts) {
      const { unigrams, bigrams } = extractFeatures(text);
      const uniqueFeatures = new Set<string>([...unigrams, ...bigrams]);
      for (const feat of uniqueFeatures) {
        docFreq.set(feat, (docFreq.get(feat) ?? 0) + 1);
      }
    }

    for (const [feat, df] of docFreq.entries()) {
      this.idf.set(feat, Math.log((this.chunkCount + 1) / (df + 1)) + 1.0);
    }
    this.defaultIdf = Math.log(this.chunkCount + 1) + 1.0;
  }

  vectorize(text: string): LocalChunkVector {
    const { unigrams, bigrams } = extractFeatures(text);
    const counts = new Map<string, number>();

    for (const u of unigrams) {
      counts.set(u, (counts.get(u) ?? 0) + 1);
    }
    for (const b of bigrams) {
      counts.set(b, (counts.get(b) ?? 0) + 1.35);
    }

    const weights = new Map<string, number>();
    let normSq = 0;

    for (const [feat, tf] of counts.entries()) {
      const idfVal = this.idf.get(feat) ?? this.defaultIdf;
      const w = (1 + Math.log(tf)) * idfVal;
      weights.set(feat, w);
      normSq += w * w;
    }

    return {
      weights,
      norm: Math.sqrt(normSq),
      unigramSet: new Set(unigrams),
      bigramSet: new Set(bigrams),
    };
  }

  /**
   * Deterministic TF-IDF + word-bigram hybrid cosine similarity calibrated for the 0.45 gate:
   * - Combines L2-normalized TF-IDF + bigram cosine similarity with IDF-weighted query concept recall
   *   so short questions against ~375-word legal chunks aren't overly penalized by chunk length,
   *   while out-of-scope questions with 0–1 incidental term hits stay well below 0.45.
   */
  similarity(queryVec: LocalChunkVector, chunkVec: LocalChunkVector): number {
    if (queryVec.norm === 0 || chunkVec.norm === 0 || queryVec.unigramSet.size === 0) {
      return 0;
    }

    let dot = 0;
    for (const [feat, qWeight] of queryVec.weights.entries()) {
      const cWeight = chunkVec.weights.get(feat);
      if (cWeight !== undefined) {
        dot += qWeight * cWeight;
      }
    }

    if (dot === 0) return 0;

    const rawCosine = dot / (queryVec.norm * chunkVec.norm);

    let totalQueryIdf = 0;
    let matchedQueryIdf = 0;
    let matchedUnigrams = 0;

    for (const u of queryVec.unigramSet) {
      const termIdf = this.idf.get(u) ?? this.defaultIdf;
      totalQueryIdf += termIdf;
      if (chunkVec.unigramSet.has(u)) {
        matchedQueryIdf += termIdf;
        matchedUnigrams++;
      }
    }

    if (matchedUnigrams === 0 || totalQueryIdf === 0) return 0;

    let matchedBigrams = 0;
    for (const b of queryVec.bigramSet) {
      if (chunkVec.bigramSet.has(b)) {
        matchedBigrams++;
      }
    }

    const queryCoverage = matchedQueryIdf / totalQueryIdf;
    const scaledCosine = Math.min(1, Math.pow(rawCosine, 0.72) * 1.4);
    const bigramBoost = matchedBigrams > 0 ? Math.min(0.12, matchedBigrams * 0.06) : 0;

    let score = 0.54 * queryCoverage + 0.46 * scaledCosine + bigramBoost;

    // Guard against incidental 1-word overlap on multi-word out-of-scope questions
    if (queryVec.unigramSet.size >= 3 && matchedUnigrams === 1 && matchedBigrams === 0) {
      score *= 0.52;
    }

    return Math.max(0, Math.min(0.98, Number(score.toFixed(4))));
  }
}
