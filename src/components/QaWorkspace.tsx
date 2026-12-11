import {
  Activity,
  AlertCircle,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileCheck2,
  FileSearch,
  Layers,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import type {
  ChatMessage,
  Citation,
  CooldownStatus,
  DocumentSummary,
  QueryResponse,
} from '../types.ts';
import type { InspectorTarget } from './CitationInspectorDrawer.tsx';

interface QaWorkspaceProps {
  activeDocument: DocumentSummary | null;
  messages: ChatMessage[];
  isAsking: boolean;
  cooldownStatus: CooldownStatus | null;
  onAskQuestion: (question: string) => void;
  onClearChat: () => void;
  onInspectCitation: (target: InspectorTarget) => void;
}

interface StarterCardItem {
  tag: string;
  question: string;
  variant: 'clause' | 'compliance' | 'trap';
}

function getSimilarityBarColor(score: number): string {
  if (score >= 0.7) return 'bg-emerald-500';
  if (score >= 0.45) return 'bg-indigo-500';
  return 'bg-amber-500';
}

function getSimilarityPillClass(score: number): string {
  if (score >= 0.7) {
    return 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/25';
  }
  if (score >= 0.45) {
    return 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-500/25';
  }
  return 'bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/25';
}

function RetrievalTraceBar({
  response,
  onInspectCitation,
}: {
  response: QueryResponse;
  onInspectCitation: (target: InspectorTarget) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const chunkCount = response.retrievedChunkCount ?? response.retrievedChunks?.length ?? 4;
  const peakScore = response.topSimilarity;
  const latencyText =
    typeof response.latencyMs === 'number'
      ? `${(response.latencyMs / 1000).toFixed(1)}s`
      : null;
  const chunks = response.retrievedChunks ?? [];

  return (
    <div className="mb-2 rounded-xl border border-slate-200/90 dark:border-white/[0.08] bg-white/80 dark:bg-[#111827]/70 backdrop-blur-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full px-3.5 py-2 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-semibold shrink-0">
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            Retrieval Trace
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
            ·
          </span>
          <span className="truncate tabular-nums">
            {chunkCount} {chunkCount === 1 ? 'Chunk' : 'Chunks'} Retrieved · Peak Similarity:{' '}
            <span className="font-semibold text-slate-900 dark:text-white">
              {peakScore.toFixed(2)}
            </span>
            {latencyText && (
              <>
                {' '}
                · {response.found ? 'Grounded' : 'Verified'} in {latencyText}
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
          <span className="hidden sm:inline">{expanded ? 'Hide chunks' : 'Inspect trace'}</span>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </div>
      </button>

      {expanded && chunks.length > 0 && (
        <div className="px-3.5 py-3 border-t border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-[#0B101B]/80 space-y-2">
          <div className="flex items-center justify-between text-[10.5px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <span>Top Candidate Chunks (Cosine Similarity)</span>
            <span className="tabular-nums">Cutoff: ≥ 0.45</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {chunks.map((chunk, idx) => {
              const pct = Math.max(4, Math.min(100, Math.round(chunk.similarityScore * 100)));
              return (
                <button
                  key={`${chunk.pageNumber}-${idx}`}
                  type="button"
                  onClick={() =>
                    onInspectCitation({
                      pageNumber: chunk.pageNumber,
                      sectionTitle: chunk.sectionTitle,
                      similarityScore: chunk.similarityScore,
                    })
                  }
                  className="text-left rounded-lg border border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#111827] hover:border-indigo-300 dark:hover:border-indigo-500/40 px-3 py-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                      p.{chunk.pageNumber} · {chunk.sectionTitle}
                    </span>
                    <span
                      className={`font-semibold tabular-nums shrink-0 ${
                        chunk.passedThreshold
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {chunk.similarityScore.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-1.5 relative h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/[0.07] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${getSimilarityBarColor(
                        chunk.similarityScore
                      )}`}
                      style={{ width: `${pct}%` }}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 w-px bg-slate-400/70 dark:bg-white/40"
                      style={{ left: '45%' }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function CitationAccordion({
  citation,
  defaultExpanded,
  onInspectCitation,
}: {
  citation: Citation;
  defaultExpanded: boolean;
  onInspectCitation: (target: InspectorTarget) => void;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [copied, setCopied] = useState(false);

  const pct = Math.max(4, Math.min(100, Math.round(citation.similarityScore * 100)));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(citation.quotedPassage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure in restricted iframe contexts
    }
  };

  const inspectTarget: InspectorTarget = {
    pageNumber: citation.pageNumber,
    quotedPassage: citation.quotedPassage,
    sectionTitle: citation.sectionTitle,
    similarityScore: citation.similarityScore,
  };

  return (
    <div className="border-t border-slate-100 dark:border-white/[0.06]">
      <div className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-white/[0.025] transition-colors">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onInspectCitation(inspectTarget)}
            title={`Open Page ${citation.pageNumber} and highlight quote`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/80 dark:border-indigo-400/25 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <BookOpen className="w-3 h-3" aria-hidden="true" />
            Source — Page {citation.pageNumber}
          </button>

          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {citation.sectionTitle}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium tabular-nums whitespace-nowrap ${getSimilarityPillClass(
              citation.similarityScore
            )}`}
          >
            {pct}% · {citation.similarityScore.toFixed(2)}
          </span>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse citation details' : 'Expand citation details'}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            {expanded ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="px-5 pb-4 pt-2 bg-slate-50/60 dark:bg-[#0B101B]/60 space-y-3">
          {/* Cosine Similarity Visual Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium text-slate-600 dark:text-slate-300 truncate">
                {citation.sectionTitle}
              </span>
              <span className="tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                Cosine similarity{' '}
                <strong className="text-slate-900 dark:text-white">
                  {citation.similarityScore.toFixed(2)}
                </strong>{' '}
                / 1.00
              </span>
            </div>
            <div className="relative h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-white/[0.08] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${getSimilarityBarColor(
                  citation.similarityScore
                )}`}
                style={{ width: `${pct}%` }}
              />
              <div
                aria-hidden="true"
                title="0.45 retrieval threshold"
                className="absolute top-0 bottom-0 w-0.5 bg-slate-500/60 dark:bg-white/40"
                style={{ left: '45%' }}
              />
            </div>
          </div>

          <blockquote className="border-l-[3px] border-l-indigo-500 bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-white/[0.08] rounded-r-xl px-4 py-3 text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed shadow-2xs">
            &ldquo;{citation.quotedPassage}&rdquo;
          </blockquote>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.09] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                  Copied Quote
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Quote
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onInspectCitation(inspectTarget)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Inspect on Page {citation.pageNumber}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function QaWorkspace({
  activeDocument,
  messages,
  isAsking,
  cooldownStatus,
  onAskQuestion,
  onClearChat,
  onInspectCitation,
}: QaWorkspaceProps) {
  const [inputValue, setInputValue] = useState('');
  const [cooldownRemainingSec, setCooldownRemainingSec] = useState<number>(0);
  const feedEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!cooldownStatus?.active) {
      setCooldownRemainingSec(0);
      return;
    }
    const update = () => {
      const rem = Math.max(1, Math.ceil((cooldownStatus.retryAt - Date.now()) / 1000));
      setCooldownRemainingSec(rem);
    };
    update();
    const id = window.setInterval(update, 400);
    return () => window.clearInterval(id);
  }, [cooldownStatus]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAsking]);

  // Auto-expand textarea height cleanly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [inputValue]);

  const starterCards = useMemo<StarterCardItem[]>(() => {
    const chips = activeDocument?.sampleQuestions ?? [];
    if (chips.length === 0) return [];

    const answerables = chips.filter((c) => c.type === 'answerable');
    const outOfScopes = chips.filter((c) => c.type === 'out_of_scope');

    const cards: StarterCardItem[] = [];
    if (answerables[0]) {
      cards.push({
        tag: 'Clause Lookup',
        question: answerables[0].text,
        variant: 'clause',
      });
    }
    if (answerables[1]) {
      cards.push({
        tag: 'Compliance Rule',
        question: answerables[1].text,
        variant: 'compliance',
      });
    }
    if (outOfScopes[0]) {
      cards.push({
        tag: 'Hallucination Trap',
        question: outOfScopes[0].text,
        variant: 'trap',
      });
    }
    return cards;
  }, [activeDocument]);

  const submitQuestion = () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isAsking || !activeDocument || activeDocument.status !== 'indexed') return;
    setInputValue('');
    onAskQuestion(trimmed);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitQuestion();
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitQuestion();
    }
  };

  const handleStarterClick = (questionText: string) => {
    if (isAsking || !activeDocument || activeDocument.status !== 'indexed') return;
    onAskQuestion(questionText);
  };

  const isDisabled = !activeDocument || activeDocument.status !== 'indexed' || isAsking;

  return (
    <section className="relative flex-1 flex flex-col min-h-0 bg-[#F8FAFC] dark:bg-[#090D16] overflow-hidden">
      {/* Subtle Ambient Radial Glow (Obsidian Dark Mode) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[680px] h-[340px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.14),rgba(6,182,212,0.06)_50%,transparent_75%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.22),rgba(6,182,212,0.1)_48%,transparent_74%)] blur-2xl"
      />

      {/* Workspace Context Header */}
      <div className="relative z-10 px-6 py-3 bg-white/80 dark:bg-[#0D1321]/80 backdrop-blur-md border-b border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-sm font-semibold text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            Q&amp;A Workspace
          </h1>
          {activeDocument && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                /
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {activeDocument.title}
              </span>
            </>
          )}
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearChat}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.07] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Clear thread
          </button>
        )}
      </div>

      {/* Main Scrollable Feed */}
      <div className="relative z-10 flex-1 overflow-y-auto px-5 sm:px-8 py-6">
        <div className="max-w-3xl mx-auto h-full flex flex-col">
          {messages.length === 0 && !isAsking ? (
            <div className="flex-1 flex items-center justify-center py-4">
              <div className="w-full max-w-2xl space-y-4">
                {/* Elevated Bento Hero Card */}
                <div className="relative rounded-2xl bg-white/95 dark:bg-[#111827]/90 backdrop-blur-md border border-slate-200/90 dark:border-white/[0.08] shadow-sm dark:shadow-[0_24px_64px_-24px_rgba(0,0,0,0.85)] p-7 sm:p-9 text-center overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent"
                  />

                  <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-500 text-white shadow-[0_0_28px_rgba(99,102,241,0.42)] flex items-center justify-center mb-5">
                    <FileSearch className="w-6 h-6" aria-hidden="true" />
                  </div>

                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-white leading-snug">
                    Verify policy clauses and contract terms with verbatim evidence
                  </h2>

                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl mx-auto">
                    Every question is embedded and matched against indexed passages from{' '}
                    <strong className="font-semibold text-slate-900 dark:text-slate-200">
                      {activeDocument?.title ?? 'your active document'}
                    </strong>
                    . Claims require a qualifying page citation, or ClauseLedger declines instead of
                    guessing.
                  </p>

                  {/* 4-Stat Telemetry Strip */}
                  <div className="mt-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-left">
                    <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.07] px-3.5 py-2.5">
                      <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Total Pages
                      </div>
                      <div className="mt-1 text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                        {activeDocument ? activeDocument.pageCount : '—'}
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.07] px-3.5 py-2.5">
                      <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Indexed Chunks
                      </div>
                      <div className="mt-1 text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                        {activeDocument ? activeDocument.chunkCount : '—'}
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.07] px-3.5 py-2.5">
                      <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Embedding Model
                      </div>
                      <div
                        title={
                          activeDocument?.embeddingMode === 'local'
                            ? 'Local Hybrid TF-IDF + Bigram Cosine Fallback'
                            : 'gemini-embedding-001'
                        }
                        className="mt-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 truncate"
                      >
                        {activeDocument?.embeddingMode === 'local'
                          ? 'hybrid-tfidf-fallback'
                          : 'gemini-embedding-001'}
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.07] px-3.5 py-2.5">
                      <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Threshold
                      </div>
                      <div className="mt-1 text-base font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        ≥ 0.45
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6 pb-4">
              {messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-2xl bg-slate-900 dark:bg-indigo-600 text-white rounded-2xl rounded-br-sm px-4 py-3 text-sm leading-relaxed shadow-sm">
                        {msg.text}
                      </div>
                    </div>
                  );
                }

                if (msg.error) {
                  return (
                    <div key={msg.id} className="flex justify-start">
                      <div
                        role="alert"
                        className="w-full bg-white dark:bg-[#111827] border border-red-200 dark:border-red-500/30 rounded-2xl shadow-sm px-5 py-4 flex items-start gap-3"
                      >
                        <AlertCircle
                          className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="text-sm text-slate-700 dark:text-slate-300">
                          <p className="font-semibold text-red-800 dark:text-red-300">
                            Unable to process question
                          </p>
                          <p className="mt-1 text-red-700/90 dark:text-red-300/80">{msg.error}</p>
                        </div>
                      </div>
                    </div>
                  );
                }

                const resp = msg.response;
                if (!resp) return null;

                // Sharp Security Shield Refusal Card
                if (!resp.found) {
                  const peakPct = Math.max(
                    3,
                    Math.min(100, Math.round(resp.topSimilarity * 100))
                  );
                  return (
                    <div key={msg.id} className="w-full">
                      <RetrievalTraceBar
                        response={resp}
                        onInspectCitation={onInspectCitation}
                      />

                      <div className="w-full bg-white dark:bg-[#111827] border border-amber-200/90 dark:border-amber-500/30 rounded-2xl shadow-sm overflow-hidden">
                        <div className="px-5 py-4 bg-amber-50/50 dark:bg-amber-500/[0.06] flex items-start gap-3.5">
                          <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/15 border border-amber-200/90 dark:border-amber-500/30 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5 shadow-[0_0_20px_rgba(245,158,11,0.18)]">
                            <ShieldAlert className="w-4.5 h-4.5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                                  Not found in document
                                </h3>
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10.5px] font-semibold">
                                  Anti-Hallucination Shield
                                </span>
                              </div>
                              <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-[#0D1321] border border-amber-200 dark:border-amber-500/30 text-[11px] font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                                Peak: {resp.topSimilarity.toFixed(2)} &lt; 0.45 required
                              </span>
                            </div>

                            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                              {resp.refusalNote ||
                                'No passage matched closely enough to verify this claim, so ClauseLedger declined instead of guessing.'}
                            </p>

                            {/* Peak Similarity vs. 0.45 Required Threshold Visual Meter */}
                            <div className="mt-3.5 rounded-xl bg-white/90 dark:bg-[#0B101B]/90 border border-amber-200/70 dark:border-white/[0.07] p-3">
                              <div className="flex items-center justify-between text-[11px] font-medium mb-1.5">
                                <span className="text-slate-600 dark:text-slate-300">
                                  Highest Similarity Found ({resp.topSimilarity.toFixed(2)})
                                </span>
                                <span className="text-amber-700 dark:text-amber-400 tabular-nums">
                                  Required Threshold: 0.45
                                </span>
                              </div>
                              <div className="relative h-2 w-full rounded-full bg-slate-100 dark:bg-white/[0.07] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-amber-500 transition-all duration-500"
                                  style={{ width: `${peakPct}%` }}
                                />
                                <div
                                  aria-hidden="true"
                                  className="absolute top-0 bottom-0 w-0.5 bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.7)]"
                                  style={{ left: '45%' }}
                                />
                              </div>
                              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                                {resp.thresholdBlocked
                                  ? 'Short-circuited in memory before LLM generation because top passage similarity fell below 0.45.'
                                  : 'Declined after strict context verification confirmed no supporting passage exists.'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                // Grounded Answer Card with Retrieval Trace & Interactive Citations
                return (
                  <div key={msg.id} className="w-full">
                    <RetrievalTraceBar
                      response={resp}
                      onInspectCitation={onInspectCitation}
                    />

                    <article className="w-full bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-white/[0.08] rounded-2xl shadow-sm overflow-hidden">
                      <div className="px-5 py-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/25 text-[11px] font-semibold">
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                              aria-hidden="true"
                            />
                            Verified Grounded Answer
                          </span>
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                            {resp.citations.length}{' '}
                            {resp.citations.length === 1 ? 'citation' : 'citations'} · Peak match{' '}
                            {(resp.topSimilarity * 100).toFixed(0)}%
                          </span>
                        </div>
                        <p className="text-[15px] text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
                          {resp.answer}
                        </p>
                      </div>

                      {resp.citations.map((citation, idx) => (
                        <CitationAccordion
                          key={`${msg.id}-cite-${idx}`}
                          citation={citation}
                          defaultExpanded={idx === 0}
                          onInspectCitation={onInspectCitation}
                        />
                      ))}
                    </article>
                  </div>
                );
              })}

              {isAsking && (
                <div className="flex justify-start">
                  <div className="w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-sm px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-3">
                      <Loader2
                        className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        Embedding query, retrieving top-4 chunks, and verifying verbatim citations...
                      </span>
                    </div>

                    {cooldownStatus?.active && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200/90 dark:border-amber-500/30 text-xs font-medium text-amber-800 dark:text-amber-300 tabular-nums whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                        API cooling down — retrying in {cooldownRemainingSec || cooldownStatus.delaySec}s...
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div ref={feedEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Dock: Tactile 3-Column Starter Cards + Floating Glassmorphic Composer */}
      <div className="relative z-10 px-5 sm:px-8 pb-5 pt-2 shrink-0 bg-gradient-to-t from-[#F8FAFC] via-[#F8FAFC]/95 dark:from-[#090D16] dark:via-[#090D16]/95 to-transparent">
        <div className="max-w-3xl mx-auto space-y-3">
          {starterCards.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {starterCards.map((card) => {
                const isTrap = card.variant === 'trap';
                return (
                  <button
                    key={card.question}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleStarterClick(card.question)}
                    className={`group text-left rounded-xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0 cursor-pointer flex flex-col justify-between gap-2 ${
                      isTrap
                        ? 'bg-amber-50/75 dark:bg-amber-500/[0.07] border-amber-200/90 dark:border-amber-500/25 hover:border-amber-400 dark:hover:border-amber-400/50 hover:shadow-[0_8px_24px_-12px_rgba(245,158,11,0.35)]'
                        : 'bg-white dark:bg-[#111827]/90 border-slate-200/90 dark:border-white/[0.08] hover:border-indigo-400/80 dark:hover:border-indigo-400/50 hover:shadow-[0_8px_24px_-12px_rgba(99,102,241,0.38)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {card.variant === 'clause' && (
                          <FileCheck2
                            className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {card.variant === 'compliance' && (
                          <ShieldCheck
                            className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {card.variant === 'trap' && (
                          <ShieldAlert
                            className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`text-[11px] font-semibold ${
                            isTrap
                              ? 'text-amber-800 dark:text-amber-300'
                              : card.variant === 'compliance'
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-indigo-700 dark:text-indigo-300'
                          }`}
                        >
                          {card.tag}
                        </span>
                      </div>
                      <ArrowRight
                        className={`w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 ${
                          isTrap
                            ? 'text-amber-500 dark:text-amber-400'
                            : 'text-slate-400 group-hover:text-indigo-500 dark:group-hover:text-indigo-400'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <p
                      className={`text-xs font-medium leading-snug line-clamp-2 ${
                        isTrap
                          ? 'text-amber-950 dark:text-amber-100'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {card.question}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* Floating Glassmorphic Bottom Composer */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-white/95 dark:bg-[#111827]/90 backdrop-blur-xl border border-slate-200 dark:border-white/[0.1] shadow-lg dark:shadow-[0_18px_48px_-16px_rgba(0,0,0,0.85)] focus-within:border-indigo-500 dark:focus-within:border-indigo-400/70 focus-within:ring-4 focus-within:ring-indigo-500/15 transition-all p-2.5 pl-4 flex items-end gap-3"
          >
            <Layers
              className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mb-2 hidden sm:block"
              aria-hidden="true"
            />
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
              disabled={isDisabled}
              placeholder={
                activeDocument?.status === 'indexing'
                  ? 'Waiting for document embeddings to finish...'
                  : 'Ask a policy or contract question — citations verified verbatim...'
              }
              aria-label="Ask a question about the active document"
              className="flex-1 min-w-0 py-1.5 text-sm bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none disabled:opacity-60 resize-none leading-relaxed max-h-[140px]"
            />

            <div className="flex items-center gap-2 shrink-0 mb-0.5">
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] text-[10.5px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap select-none">
                Enter ↵
              </span>

              <button
                type="submit"
                disabled={isDisabled || !inputValue.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.35)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 hidden sm:block" aria-hidden="true" />
                <span>Ask</span>
                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
