import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Target,
  XCircle,
} from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';
import type {
  BenchmarkQuestion,
  BenchmarkResultRow,
  Citation,
  CooldownStatus,
  DocumentSummary,
} from '../types.ts';
import type { InspectorTarget } from './CitationInspectorDrawer.tsx';

type FilterMode = 'all' | 'answerable' | 'out_of_scope' | 'passed' | 'failed';
export type BenchmarkPhase =
  | 'idle'
  | 'generating'
  | 'embedding'
  | 'evaluating'
  | 'done'
  | 'cancelled';

interface BenchmarkTabProps {
  activeDocument: DocumentSummary | null;
  questions: BenchmarkQuestion[];
  resultsByQuestionId: Record<number, BenchmarkResultRow>;
  isRunning: boolean;
  isGenerating: boolean;
  benchmarkPhase: BenchmarkPhase;
  elapsedMs: number | null;
  benchmarkError: string | null;
  cooldownStatus: CooldownStatus | null;
  embeddingMode: 'gemini' | 'local';
  onRunBenchmark: () => void;
  onRegenerateBenchmark: () => void;
  onStopBenchmark: () => void;
  onInspectCitation: (target: InspectorTarget) => void;
}

function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

function CircularProgressRing({
  percentage,
  centerLabel,
  strokeClass,
  isIdle,
}: {
  percentage: number;
  centerLabel: string;
  strokeClass: string;
  isIdle: boolean;
}) {
  const size = 68;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative w-[68px] h-[68px] shrink-0 flex items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-slate-100 dark:stroke-white/[0.08]"
        />
        {!isIdle && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={`${strokeClass} transition-[stroke-dashoffset] duration-700 ease-out`}
          />
        )}
      </svg>
      <span className="absolute text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
        {centerLabel}
      </span>
    </div>
  );
}

function BenchmarkCitationPreview({
  citation,
  onInspectCitation,
}: {
  citation: Citation;
  onInspectCitation: (target: InspectorTarget) => void;
}) {
  const [copied, setCopied] = useState(false);
  const pct = Math.max(4, Math.min(100, Math.round(citation.similarityScore * 100)));

  const barColor =
    citation.similarityScore >= 0.7
      ? 'bg-emerald-500'
      : citation.similarityScore >= 0.45
        ? 'bg-indigo-500'
        : 'bg-amber-500';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(citation.quotedPassage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  return (
    <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] p-4 shadow-2xs space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-900 dark:text-white">
          Page {citation.pageNumber} · {citation.sectionTitle}
        </span>

        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-400/25 text-[11px] font-medium tabular-nums">
            {pct}% match ({citation.similarityScore.toFixed(2)})
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void handleCopy();
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-white/[0.09] bg-slate-50 dark:bg-white/[0.05] text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-500" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" aria-hidden="true" />
                Copy
              </>
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspectCitation({
                pageNumber: citation.pageNumber,
                quotedPassage: citation.quotedPassage,
                sectionTitle: citation.sectionTitle,
                similarityScore: citation.similarityScore,
              });
            }}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <BookOpen className="w-3 h-3" aria-hidden="true" />
            Inspect in Reader
          </button>
        </div>
      </div>

      {/* Similarity Bar */}
      <div className="relative h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/[0.07] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
        <div
          aria-hidden="true"
          className="absolute top-0 bottom-0 w-0.5 bg-slate-400/70 dark:bg-white/40"
          style={{ left: '45%' }}
        />
      </div>

      <blockquote className="border-l-[3px] border-l-indigo-500 bg-slate-50/80 dark:bg-[#0B101B]/80 rounded-r-lg px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
        &ldquo;{citation.quotedPassage}&rdquo;
      </blockquote>
    </div>
  );
}

export function BenchmarkTab({
  activeDocument,
  questions,
  resultsByQuestionId,
  isRunning,
  isGenerating,
  benchmarkPhase,
  elapsedMs,
  benchmarkError,
  cooldownStatus,
  embeddingMode,
  onRunBenchmark,
  onRegenerateBenchmark,
  onStopBenchmark,
  onInspectCitation,
}: BenchmarkTabProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [expandedRowId, setExpandedRowId] = useState<number | null>(null);
  const [cooldownRemainingSec, setCooldownRemainingSec] = useState<number>(0);

  useEffect(() => {
    setFilter('all');
    setExpandedRowId(null);
  }, [activeDocument?.id]);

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

  const isUploadedPdf = Boolean(activeDocument && !activeDocument.isPreloaded);
  const hasGeneratedQuestions = questions.length > 0;

  const completedResults = Object.values(resultsByQuestionId);
  const completedCount = completedResults.length;
  const totalCount = questions.length || 15;

  const outOfScopeTotal = questions.filter((q) => q.type === 'out_of_scope').length || 5;
  const answerableTotal = questions.filter((q) => q.type === 'answerable').length || 10;

  const outOfScopeResults = completedResults.filter((r) => r.type === 'out_of_scope');
  const outOfScopeDeclined = outOfScopeResults.filter((r) => r.passed).length;
  const outOfScopeHallucinated = outOfScopeResults.filter((r) => !r.passed).length;

  const refusalPct =
    outOfScopeResults.length > 0
      ? Math.round((outOfScopeDeclined / outOfScopeResults.length) * 100)
      : 0;

  const hallucinationRate =
    outOfScopeResults.length > 0
      ? Math.round((outOfScopeHallucinated / outOfScopeResults.length) * 100)
      : null;

  const answerableResults = completedResults.filter((r) => r.type === 'answerable');
  const answerableAccurate = answerableResults.filter((r) => r.passed).length;
  const accuracyPct =
    answerableResults.length > 0
      ? Math.round((answerableAccurate / answerableResults.length) * 100)
      : 0;

  const passedCount = completedResults.filter((r) => r.passed).length;
  const failedCount = completedResults.filter((r) => !r.passed).length;

  const filteredQuestions = questions.filter((q) => {
    const res = resultsByQuestionId[q.id];
    if (filter === 'answerable') return q.type === 'answerable';
    if (filter === 'out_of_scope') return q.type === 'out_of_scope';
    if (filter === 'passed') return Boolean(res && res.passed);
    if (filter === 'failed') return Boolean(res && !res.passed);
    return true;
  });

  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isCompletedAll = !isRunning && completedCount === totalCount && elapsedMs !== null;
  const isBusy = isRunning || isGenerating;

  return (
    <section className="flex-1 overflow-y-auto bg-[#F8FAFC] dark:bg-[#090D16]">
      <div className="max-w-6xl mx-auto p-6 sm:p-8 space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
                15-Question Evaluation Benchmark
              </h1>
              {isUploadedPdf && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-400/25 text-[11px] font-medium whitespace-nowrap">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  Dynamic Ground Truth
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {activeDocument?.title ?? 'Active Document'} · 10 answerable questions with{' '}
              {isUploadedPdf
                ? 'auto-extracted ground-truth pages (±1 tolerance)'
                : 'expected page verification'}{' '}
              and 5 out-of-scope refusal tests.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Subtle Amber API Cooldown Pill */}
            {cooldownStatus?.active && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200/90 dark:border-amber-500/30 text-xs font-medium text-amber-800 dark:text-amber-300 tabular-nums whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                API cooling down — retrying in {cooldownRemainingSec || cooldownStatus.delaySec}s...
              </span>
            )}

            {/* Local Hybrid Fallback Indicator when Embedding Quota Exhausted */}
            {embeddingMode === 'local' && completedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.08] text-[11px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                Hybrid TF-IDF Cosine
              </span>
            )}

            {/* Live / Final Elapsed-Time Badge */}
            {isRunning && elapsedMs !== null && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/80 dark:border-indigo-400/30 text-xs font-medium text-indigo-700 dark:text-indigo-300 tabular-nums whitespace-nowrap">
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                Running {completedCount}/{totalCount} · {formatSeconds(elapsedMs)}
              </span>
            )}

            {isCompletedAll && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 text-xs font-medium text-emerald-700 dark:text-emerald-300 tabular-nums whitespace-nowrap">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Completed {completedCount}/{totalCount} in {formatSeconds(elapsedMs)}
              </span>
            )}

            {!isRunning &&
              completedCount > 0 &&
              completedCount < totalCount &&
              elapsedMs !== null && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  Stopped {completedCount}/{totalCount} at {formatSeconds(elapsedMs)}
                </span>
              )}

            {/* Secondary Regenerate Test Set Button for Uploaded PDFs */}
            {isUploadedPdf && hasGeneratedQuestions && !isRunning && (
              <button
                type="button"
                onClick={onRegenerateBenchmark}
                disabled={isGenerating || !activeDocument || activeDocument.status !== 'indexed'}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.1] disabled:opacity-50 rounded-xl shadow-2xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ${
                    isGenerating ? 'animate-spin' : ''
                  }`}
                  aria-hidden="true"
                />
                {isGenerating ? 'Regenerating...' : 'Regenerate Test Set'}
              </button>
            )}

            {/* Primary Run / Generate & Run / Stop Button */}
            {isRunning ? (
              <button
                type="button"
                onClick={onStopBenchmark}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-500/15 hover:bg-red-100 dark:hover:bg-red-500/25 border border-red-200 dark:border-red-500/30 rounded-xl shadow-2xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                Stop Evaluation
              </button>
            ) : (
              <button
                type="button"
                onClick={onRunBenchmark}
                disabled={isBusy || !activeDocument || activeDocument.status !== 'indexed'}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-xl shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                {isUploadedPdf && !hasGeneratedQuestions
                  ? 'Generate & Run 15-Question Benchmark'
                  : 'Run 15-Question Benchmark'}
              </button>
            )}
          </div>
        </div>

        {/* Live Progress Indicator */}
        {(isRunning || (completedCount > 0 && completedCount < totalCount)) && (
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-sm px-5 py-4 space-y-2.5">
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="font-medium text-slate-800 dark:text-slate-100 flex items-center gap-2">
                {isRunning && (
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin text-indigo-600 dark:text-indigo-400"
                    aria-hidden="true"
                  />
                )}
                {isRunning
                  ? cooldownStatus?.active
                    ? `API cooling down (attempt ${cooldownStatus.attempt}/${cooldownStatus.maxRetries}) — retrying in ${cooldownRemainingSec || cooldownStatus.delaySec}s...`
                    : benchmarkPhase === 'generating'
                      ? 'Generating 15 ground-truth questions across representative pages...'
                      : benchmarkPhase === 'embedding'
                        ? 'Batch-embedding all 15 questions in 1 request and short-circuiting < 0.45...'
                        : 'Running 2 paced evaluation workers (900ms stagger) on qualifying passages...'
                  : `Evaluation stopped at ${completedCount} of ${totalCount} questions`}
              </span>
              <span className="font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                {completedCount}/{totalCount} ({progressPct}%)
                {elapsedMs !== null ? ` · ${formatSeconds(elapsedMs)}` : ''}
              </span>
            </div>
            <div className="h-2 w-full bg-slate-100 dark:bg-white/[0.07] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full transition-all duration-200"
                style={{ width: `${Math.max(isRunning ? 6 : 0, progressPct)}%` }}
              />
            </div>
          </div>
        )}

        {benchmarkError && (
          <div
            role="alert"
            className="bg-white dark:bg-[#111827] border border-red-200 dark:border-red-500/30 rounded-2xl shadow-sm px-5 py-3.5 flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{benchmarkError}</span>
          </div>
        )}

        {/* 3 Visual Analytics Metric Cards with Animated SVG Progress Rings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Grounded Answer Accuracy */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-white/[0.08] rounded-2xl shadow-sm p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Target className="w-3.5 h-3.5 text-indigo-500" aria-hidden="true" />
                <span>Grounded Answer Accuracy</span>
              </div>
              <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white tabular-nums">
                {answerableResults.length > 0
                  ? `${answerableAccurate} / ${answerableTotal}`
                  : '—'}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {answerableResults.length > 0
                  ? `${answerableAccurate} of ${answerableTotal} answerable verified`
                  : `${answerableTotal} page-grounded checks ready`}
              </p>
            </div>

            <CircularProgressRing
              percentage={accuracyPct}
              centerLabel={answerableResults.length > 0 ? `${accuracyPct}%` : '—'}
              strokeClass={accuracyPct >= 80 ? 'stroke-emerald-500' : 'stroke-indigo-500'}
              isIdle={answerableResults.length === 0}
            />
          </div>

          {/* Card 2: Out-of-Scope Refusal Rate */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-white/[0.08] rounded-2xl shadow-sm p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                <span>Out-of-Scope Refusal Rate</span>
              </div>
              <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white tabular-nums">
                {outOfScopeResults.length > 0
                  ? `${outOfScopeDeclined} / ${outOfScopeTotal}`
                  : '—'}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {outOfScopeResults.length > 0
                  ? `${outOfScopeDeclined} of ${outOfScopeTotal} traps safely declined`
                  : `${outOfScopeTotal} unanswerable traps ready`}
              </p>
            </div>

            <CircularProgressRing
              percentage={refusalPct}
              centerLabel={outOfScopeResults.length > 0 ? `${refusalPct}%` : '—'}
              strokeClass={refusalPct === 100 ? 'stroke-emerald-500' : 'stroke-amber-500'}
              isIdle={outOfScopeResults.length === 0}
            />
          </div>

          {/* Card 3: Hallucination Rate (0% Target) */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-white/[0.08] rounded-2xl shadow-sm p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <AlertCircle
                  className={`w-3.5 h-3.5 ${
                    hallucinationRate === 0
                      ? 'text-emerald-500'
                      : hallucinationRate && hallucinationRate > 0
                        ? 'text-red-500'
                        : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span>Hallucination Rate</span>
              </div>
              <div
                className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${
                  hallucinationRate === null
                    ? 'text-slate-900 dark:text-white'
                    : hallucinationRate === 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                }`}
              >
                {hallucinationRate !== null ? `${hallucinationRate}%` : '—'}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {hallucinationRate === 0
                  ? '0% target achieved · zero hallucinations'
                  : hallucinationRate !== null
                    ? `${outOfScopeHallucinated} of ${outOfScopeResults.length} traps leaked`
                    : 'Target: 0% fabricated answers'}
              </p>
            </div>

            <CircularProgressRing
              percentage={
                hallucinationRate === null
                  ? 0
                  : hallucinationRate === 0
                    ? 100
                    : hallucinationRate
              }
              centerLabel={hallucinationRate !== null ? `${hallucinationRate}%` : '0%'}
              strokeClass={
                hallucinationRate === 0 ? 'stroke-emerald-500' : 'stroke-red-500'
              }
              isIdle={hallucinationRate === null}
            />
          </div>
        </div>

        {/* Dynamic Benchmark Generation Loading State */}
        {isGenerating ? (
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-sm px-6 py-12 text-center">
            <div className="mx-auto w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/80 dark:border-indigo-400/25 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Generating 15 ground-truth evaluation questions
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
              Sampling representative chunks across{' '}
              <strong className="font-medium text-slate-800 dark:text-slate-200">
                {activeDocument?.title}
              </strong>{' '}
              to author 10 page-verified factual questions and 5 out-of-scope refusal checks.
            </p>
          </div>
        ) : (
          <>
            {/* Interactive Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-slate-100 dark:bg-[#111827] border border-slate-200/80 dark:border-white/[0.08]">
                {(
                  [
                    { key: 'all', label: `All (${totalCount})` },
                    { key: 'answerable', label: `Answerable (${answerableTotal})` },
                    { key: 'out_of_scope', label: `Out-of-Scope (${outOfScopeTotal})` },
                    { key: 'passed', label: `Passed (${passedCount})` },
                    { key: 'failed', label: `Failed (${failedCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={`px-3 py-1 text-xs font-medium rounded-full transition-all whitespace-nowrap tabular-nums cursor-pointer ${
                      filter === tab.key
                        ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <span className="text-xs text-slate-500 dark:text-slate-400">
                Click any completed row to preview citations and open the Live Inspector
              </span>
            </div>

            {/* Evaluation Results Table */}
            <div className="bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-white/[0.08] rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.025] text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <th className="py-3.5 pl-5 pr-3 w-12">#</th>
                      <th className="py-3.5 px-3 min-w-[260px]">Question</th>
                      <th className="py-3.5 px-3 w-32 whitespace-nowrap">Type</th>
                      <th className="py-3.5 px-3 min-w-[260px]">Model Output</th>
                      <th className="py-3.5 px-3 w-36 whitespace-nowrap">Cited Page</th>
                      <th className="py-3.5 pl-3 pr-5 w-32 text-right whitespace-nowrap">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05] text-sm">
                    {filteredQuestions.map((q, rowIndex) => {
                      const res = resultsByQuestionId[q.id];
                      const isQueuedOrRunning = isRunning && !res;
                      const isExpanded = expandedRowId === q.id && Boolean(res);
                      const isStriped = rowIndex % 2 === 1;

                      return (
                        <Fragment key={q.id}>
                          <tr
                            onClick={() => {
                              if (res) {
                                setExpandedRowId((prev) => (prev === q.id ? null : q.id));
                              }
                            }}
                            className={`transition-colors ${
                              isQueuedOrRunning
                                ? 'bg-indigo-50/30 dark:bg-indigo-500/[0.06]'
                                : isStriped
                                  ? 'bg-slate-50/45 dark:bg-white/[0.015]'
                                  : 'bg-white dark:bg-transparent'
                            } ${
                              res
                                ? 'hover:bg-indigo-50/40 dark:hover:bg-white/[0.04] cursor-pointer'
                                : ''
                            }`}
                          >
                            <td className="py-3.5 pl-5 pr-3 text-xs font-medium text-slate-400 dark:text-slate-500 tabular-nums align-top">
                              {String(q.id).padStart(2, '0')}
                            </td>

                            <td className="py-3.5 px-3 text-[13.5px] text-slate-900 dark:text-slate-100 font-medium leading-snug align-top">
                              <div className="flex items-start gap-2">
                                <span className="flex-1">{q.question}</span>
                                {res &&
                                  (isExpanded ? (
                                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                  ))}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 align-top whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                                  q.type === 'out_of_scope'
                                    ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/25'
                                    : 'bg-slate-100/80 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-white/[0.08]'
                                }`}
                              >
                                {q.type === 'out_of_scope' ? 'Out-of-Scope' : 'Answerable'}
                              </span>
                            </td>

                            <td className="py-3.5 px-3 align-top text-slate-700 dark:text-slate-300 leading-snug">
                              {isQueuedOrRunning ? (
                                <div className="space-y-1.5 py-0.5">
                                  <div className="h-2.5 w-4/5 rounded-full bg-slate-200/80 dark:bg-white/[0.08] animate-pulse" />
                                  <div className="h-2 w-1/2 rounded-full bg-slate-200/60 dark:bg-white/[0.05] animate-pulse" />
                                </div>
                              ) : res ? (
                                <div className="space-y-1">
                                  <p
                                    className={`text-xs leading-relaxed line-clamp-2 ${
                                      !res.found
                                        ? 'font-medium text-amber-800 dark:text-amber-300'
                                        : 'text-slate-700 dark:text-slate-200'
                                    }`}
                                  >
                                    {res.answer}
                                  </p>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                    {res.evaluationNote} · Similarity {res.topSimilarity.toFixed(2)}
                                  </p>
                                </div>
                              ) : q.expectedReference ? (
                                <div className="space-y-0.5">
                                  <span className="text-xs text-slate-400 dark:text-slate-500">
                                    Ready · Ground-truth ref:
                                  </span>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 italic">
                                    &ldquo;{q.expectedReference}&rdquo;
                                  </p>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400 dark:text-slate-500">
                                  Pending benchmark run
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-3 align-top whitespace-nowrap text-xs tabular-nums">
                              {isQueuedOrRunning ? (
                                <div className="h-3 w-16 rounded-full bg-slate-200/80 dark:bg-white/[0.08] animate-pulse mt-1" />
                              ) : res ? (
                                res.citedPage !== null ? (
                                  <div>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const firstCite = res.citations[0];
                                        onInspectCitation({
                                          pageNumber: res.citedPage!,
                                          quotedPassage: firstCite?.quotedPassage,
                                          sectionTitle: firstCite?.sectionTitle,
                                          similarityScore: firstCite?.similarityScore,
                                        });
                                      }}
                                      className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline font-semibold cursor-pointer"
                                    >
                                      Page {res.citedPage}
                                    </button>
                                    {q.expectedPages && q.expectedPages.length > 0 && (
                                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                        Expected p.{q.expectedPages.join('/')}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-slate-400 dark:text-slate-500">—</span>
                                )
                              ) : q.expectedPages && q.expectedPages.length > 0 ? (
                                <span className="text-slate-500 dark:text-slate-400">
                                  Expected p.{q.expectedPages.join('/')}
                                </span>
                              ) : (
                                <span className="text-slate-500 dark:text-slate-400">
                                  Expected decline
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 pl-3 pr-5 align-top text-right whitespace-nowrap">
                              {isQueuedOrRunning ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-400/25 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                                  <Loader2
                                    className="w-3 h-3 animate-spin"
                                    aria-hidden="true"
                                  />
                                  Queued / Running...
                                </span>
                              ) : res ? (
                                res.passed ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                    <CheckCircle2
                                      className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                                      aria-hidden="true"
                                    />
                                    PASS
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 text-[11px] font-semibold text-red-700 dark:text-red-300">
                                    <XCircle
                                      className="w-3.5 h-3.5 text-red-600 dark:text-red-400"
                                      aria-hidden="true"
                                    />
                                    FAIL
                                  </span>
                                )
                              ) : (
                                <span className="text-xs text-slate-400 dark:text-slate-600">—</span>
                              )}
                            </td>
                          </tr>

                          {isExpanded && res && (
                            <tr className="bg-slate-50/80 dark:bg-[#0B101B]/80">
                              <td colSpan={6} className="px-6 py-4">
                                <div className="space-y-3.5 max-w-4xl">
                                  <div>
                                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                      Full Model Output
                                    </div>
                                    <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                                      {res.answer}
                                    </p>
                                  </div>

                                  {q.expectedReference && (
                                    <div className="text-xs text-slate-600 dark:text-slate-400">
                                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                                        Ground-Truth Reference:{' '}
                                      </span>
                                      <span className="italic">
                                        &ldquo;{q.expectedReference}&rdquo;
                                      </span>
                                    </div>
                                  )}

                                  {res.citations.length > 0 ? (
                                    <div className="space-y-2.5">
                                      <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                                        Verbatim Citations
                                      </div>
                                      {res.citations.map((cite, idx) => (
                                        <BenchmarkCitationPreview
                                          key={idx}
                                          citation={cite}
                                          onInspectCitation={onInspectCitation}
                                        />
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="text-xs font-medium tabular-nums text-amber-900 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 rounded-xl px-4 py-2.5">
                                      {res.evaluationNote} · Top retrieved similarity:{' '}
                                      {res.topSimilarity.toFixed(2)}
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}

                    {filteredQuestions.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                        >
                          {questions.length === 0
                            ? 'Click "Generate & Run 15-Question Benchmark" to create ground-truth test cases for this document.'
                            : 'No questions match the current filter.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
