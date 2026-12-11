export interface DocumentPage {
  pageNumber: number;
  sectionTitle: string;
  content: string;
}

export interface SampleQuestionChip {
  text: string;
  type: 'answerable' | 'out_of_scope';
}

export interface DocumentSummary {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  pageCount: number;
  chunkCount: number;
  status: 'indexed' | 'indexing' | 'error';
  isPreloaded: boolean;
  sampleQuestions: SampleQuestionChip[];
  hasBenchmark: boolean;
  embeddingMode?: 'gemini' | 'local';
}

export interface CooldownStatus {
  active: boolean;
  delaySec: number;
  retryAt: number;
  attempt: number;
  maxRetries: number;
  message: string;
}

export interface Citation {
  pageNumber: number;
  sectionTitle: string;
  quotedPassage: string;
  similarityScore: number;
}

export interface RetrievedChunkTrace {
  pageNumber: number;
  sectionTitle: string;
  similarityScore: number;
  passedThreshold: boolean;
}

export interface QueryResponse {
  found: boolean;
  answer: string;
  citations: Citation[];
  topSimilarity: number;
  thresholdBlocked: boolean;
  refusalNote?: string;
  retrievedChunkCount?: number;
  qualifyingChunkCount?: number;
  latencyMs?: number;
  retrievedChunks?: RetrievedChunkTrace[];
  embeddingMode?: 'gemini' | 'local';
}

export interface BenchmarkQuestion {
  id: number;
  question: string;
  type: 'answerable' | 'out_of_scope';
  expectedPages?: number[];
  expectedSnippetHint?: string;
  expectedReference?: string;
}

export interface BenchmarkResultRow {
  id: number;
  question: string;
  type: 'answerable' | 'out_of_scope';
  expectedPages?: number[];
  found: boolean;
  answer: string;
  citations: Citation[];
  citedPage: number | null;
  topSimilarity: number;
  thresholdBlocked: boolean;
  passed: boolean;
  evaluationNote: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  response?: QueryResponse;
  error?: string;
}
