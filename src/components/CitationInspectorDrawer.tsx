import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { DocumentPage } from '../types.ts';

export interface InspectorTarget {
  pageNumber: number;
  quotedPassage?: string;
  sectionTitle?: string;
  similarityScore?: number;
}

interface CitationInspectorDrawerProps {
  documentId: string;
  target: InspectorTarget;
  onClose: () => void;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findQuoteRange(content: string, quote: string): { start: number; end: number } | null {
  const trimmed = quote.trim().replace(/^["""'']+|["""'']+$/g, '').trim();
  if (!trimmed || trimmed.length < 4) return null;

  // 1. Direct case-insensitive substring match
  const lowerContent = content.toLowerCase();
  const lowerQuote = trimmed.toLowerCase();
  const directIdx = lowerContent.indexOf(lowerQuote);
  if (directIdx !== -1) {
    return { start: directIdx, end: directIdx + trimmed.length };
  }

  // 2. Whitespace-tolerant regex match (handles line breaks / multiple spaces in extracted PDFs)
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    try {
      const pattern = words.map(escapeRegExp).join('\\s+');
      const regex = new RegExp(pattern, 'i');
      const match = regex.exec(content);
      if (match && match.index !== undefined) {
        return { start: match.index, end: match.index + match[0].length };
      }
    } catch {
      // Fall through to anchor search
    }
  }

  // 3. Longest contiguous 6-word anchor fallback for quotes with minor ellipsis or punctuation diffs
  if (words.length >= 6) {
    const anchor = words.slice(0, 6).map(escapeRegExp).join('\\s+');
    try {
      const regex = new RegExp(anchor, 'i');
      const match = regex.exec(content);
      if (match && match.index !== undefined) {
        const approxEnd = Math.min(content.length, match.index + trimmed.length);
        return { start: match.index, end: approxEnd };
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function CitationInspectorDrawer({
  documentId,
  target,
  onClose,
}: CitationInspectorDrawerProps) {
  const [title, setTitle] = useState('');
  const [pages, setPages] = useState<DocumentPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPage, setSelectedPage] = useState<number>(target.pageNumber || 1);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedQuote, setCopiedQuote] = useState(false);

  const highlightRef = useRef<HTMLElement>(null);
  const readerScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch(`/api/documents/${encodeURIComponent(documentId)}/pages`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load document pages.');
        return data as { title: string; pages: DocumentPage[] };
      })
      .then((data) => {
        if (!active) return;
        setTitle(data.title);
        setPages(data.pages);
        const validTarget = data.pages.some((p) => p.pageNumber === target.pageNumber)
          ? target.pageNumber
          : data.pages[0]?.pageNumber ?? 1;
        setSelectedPage(validTarget);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load pages.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [documentId]);

  // Jump automatically whenever target page or quote changes while inspector is open
  useEffect(() => {
    if (pages.length === 0) return;
    const validTarget = pages.some((p) => p.pageNumber === target.pageNumber)
      ? target.pageNumber
      : pages[0]?.pageNumber ?? 1;
    setSelectedPage(validTarget);
  }, [target.pageNumber, target.quotedPassage, pages]);

  // Scroll to highlighted quote mark after render
  useEffect(() => {
    if (loading) return;
    const timer = window.setTimeout(() => {
      if (highlightRef.current) {
        highlightRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        readerScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [selectedPage, target.quotedPassage, loading]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const activePageData = useMemo(
    () => pages.find((p) => p.pageNumber === selectedPage) ?? pages[0] ?? null,
    [pages, selectedPage]
  );

  const isCitedPage =
    Boolean(target.quotedPassage) && activePageData?.pageNumber === target.pageNumber;

  const quoteMatchRange = useMemo(() => {
    if (!activePageData || !isCitedPage || !target.quotedPassage) return null;
    return findQuoteRange(activePageData.content, target.quotedPassage);
  }, [activePageData, isCitedPage, target.quotedPassage]);

  const matchingSearchPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return pages.filter(
      (p) => p.content.toLowerCase().includes(q) || p.sectionTitle.toLowerCase().includes(q)
    );
  }, [pages, searchQuery]);

  const renderedPageContent: ReactNode = useMemo(() => {
    if (!activePageData) return null;
    const text = activePageData.content;

    if (quoteMatchRange) {
      const before = text.slice(0, quoteMatchRange.start);
      const matched = text.slice(quoteMatchRange.start, quoteMatchRange.end);
      const after = text.slice(quoteMatchRange.end);

      return (
        <>
          {before}
          <mark
            ref={highlightRef}
            className="bg-emerald-500/20 dark:bg-emerald-400/20 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500/45 dark:ring-emerald-400/45 rounded px-1 py-0.5 shadow-[0_0_18px_rgba(16,185,129,0.22)] font-medium"
          >
            {matched}
          </mark>
          {after}
        </>
      );
    }

    return text;
  }, [activePageData, quoteMatchRange]);

  const currentIdx = pages.findIndex((p) => p.pageNumber === selectedPage);
  const canPrev = currentIdx > 0;
  const canNext = currentIdx >= 0 && currentIdx < pages.length - 1;

  const handleCopyQuote = async () => {
    if (!target.quotedPassage) return;
    try {
      await navigator.clipboard.writeText(target.quotedPassage);
      setCopiedQuote(true);
      window.setTimeout(() => setCopiedQuote(false), 1800);
    } catch {
      // Ignore clipboard failure in restricted iframes
    }
  };

  return (
    <>
      {/* Mobile / medium-screen backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-[2px] xl:hidden"
      />

      <motion.aside
        initial={{ x: 32, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 32, opacity: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        aria-label="Live Citation Inspector Document Reader"
        className="fixed right-0 top-14 bottom-0 z-40 xl:static xl:z-auto w-full sm:w-[460px] xl:w-[500px] shrink-0 bg-white dark:bg-[#0D1321] border-l border-slate-200 dark:border-white/[0.08] shadow-2xl xl:shadow-none flex flex-col min-h-0"
      >
        {/* Top Inspector Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/80 dark:border-indigo-400/25 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                Live Citation Inspector
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {title || 'Loading document...'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close citation inspector"
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Page Navigation & Search Toolbar */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!canPrev}
              onClick={() => canPrev && setSelectedPage(pages[currentIdx - 1].pageNumber)}
              aria-label="Previous page"
              className="p-1 rounded-md border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.1] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <select
              aria-label="Jump to page"
              value={selectedPage}
              onChange={(e) => setSelectedPage(Number(e.target.value))}
              className="px-2.5 py-1 rounded-md text-xs font-medium tabular-nums bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/[0.1] text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              {pages.map((p) => (
                <option key={p.pageNumber} value={p.pageNumber}>
                  Page {p.pageNumber} of {pages.length}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!canNext}
              onClick={() => canNext && setSelectedPage(pages[currentIdx + 1].pageNumber)}
              aria-label="Next page"
              className="p-1 rounded-md border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.1] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative flex-1 min-w-[140px] max-w-[200px]">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find in pages..."
              className="w-full pl-8 pr-2.5 py-1 text-xs rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/[0.1] text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Search quick-jump chips */}
        {searchQuery.trim() && (
          <div className="px-5 py-2 border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#111827]/70 flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Matches:
            </span>
            {matchingSearchPages.length > 0 ? (
              matchingSearchPages.slice(0, 8).map((p) => (
                <button
                  key={p.pageNumber}
                  type="button"
                  onClick={() => setSelectedPage(p.pageNumber)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium tabular-nums cursor-pointer transition-colors ${
                    p.pageNumber === selectedPage
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  p.{p.pageNumber}
                </button>
              ))
            ) : (
              <span className="text-[11px] text-slate-400">No pages match</span>
            )}
          </div>
        )}

        {/* Active Cited Quote Banner */}
        {isCitedPage && target.quotedPassage && (
          <div className="px-5 py-3 border-b border-emerald-200/80 dark:border-emerald-500/20 bg-emerald-50/70 dark:bg-emerald-500/[0.08] shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {quoteMatchRange
                    ? `Cited Quote Highlighted on Page ${target.pageNumber}`
                    : `Cited Passage · Page ${target.pageNumber}`}
                </span>
                {typeof target.similarityScore === 'number' && (
                  <span className="ml-1 px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-[10px] tabular-nums">
                    {(target.similarityScore * 100).toFixed(0)}% match
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleCopyQuote}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white dark:bg-white/[0.08] border border-emerald-200 dark:border-emerald-400/25 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-white/[0.14] transition-colors cursor-pointer shrink-0"
              >
                {copiedQuote ? (
                  <>
                    <Check className="w-3 h-3" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            </div>

            {!quoteMatchRange && (
              <p className="mt-1.5 text-xs text-emerald-900/90 dark:text-emerald-100/85 italic line-clamp-2">
                &ldquo;{target.quotedPassage}&rdquo;
              </p>
            )}
          </div>
        )}

        {/* Extracted Page Body */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
            Loading extracted pages...
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center p-6 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        ) : activePageData ? (
          <div ref={readerScrollRef} className="flex-1 overflow-y-auto px-5 py-5">
            <div className="flex items-center justify-between gap-2 mb-3 pb-3 border-b border-slate-200 dark:border-white/[0.08]">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                {activePageData.sectionTitle}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium tabular-nums bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 shrink-0">
                Page {activePageData.pageNumber}
              </span>
            </div>

            <div className="whitespace-pre-wrap text-[13.5px] text-slate-700 dark:text-slate-300 leading-7">
              {renderedPageContent}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center p-6 text-xs text-slate-500 dark:text-slate-400">
            No page text available.
          </div>
        )}
      </motion.aside>
    </>
  );
}
