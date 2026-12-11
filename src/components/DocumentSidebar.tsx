import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import { useState, type DragEvent } from 'react';
import type { DocumentSummary } from '../types.ts';

interface DocumentSidebarProps {
  documents: DocumentSummary[];
  activeDocument: DocumentSummary | null;
  onSelectDocument: (id: string) => void;
  onRetryIndex: (id: string) => void;
  onUploadFile: (file: File) => void;
  onTriggerUpload: () => void;
  onInspectDocument: () => void;
  isUploading: boolean;
  uploadError: string | null;
}

function formatPageBadge(count: number): string {
  return `${count} ${count === 1 ? 'pg' : 'pgs'}`;
}

export function DocumentSidebar({
  documents,
  activeDocument,
  onSelectDocument,
  onRetryIndex,
  onUploadFile,
  onTriggerUpload,
  onInspectDocument,
  isUploading,
  uploadError,
}: DocumentSidebarProps) {
  const [isDragging, setIsDragging] = useState(false);

  const uploadedDocs = documents.filter((d) => !d.isPreloaded);
  const sampleDocs = documents.filter((d) => d.isPreloaded);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onUploadFile(file);
    }
  };

  const renderDocListItem = (doc: DocumentSummary) => {
    const isSelected = activeDocument?.id === doc.id;
    return (
      <button
        key={doc.id}
        type="button"
        onClick={() => onSelectDocument(doc.id)}
        className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer ${
          isSelected
            ? 'bg-indigo-50/80 dark:bg-indigo-500/[0.14] border-indigo-200/80 dark:border-indigo-400/30 border-l-[3px] border-l-indigo-600 dark:border-l-indigo-400 text-slate-900 dark:text-white shadow-2xs'
            : 'bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-white/[0.04] hover:border-slate-200/80 dark:hover:border-white/[0.08] text-slate-700 dark:text-slate-300'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <FileText
            className={`w-4 h-4 shrink-0 mt-0.5 ${
              isSelected
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-slate-400 dark:text-slate-500'
            }`}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <span
                className={`text-[13px] font-medium leading-snug line-clamp-2 break-words [overflow-wrap:anywhere] ${
                  isSelected
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-800 dark:text-slate-200'
                }`}
              >
                {doc.title}
              </span>
              <span
                className={`shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded-md text-[11px] font-medium tabular-nums ${
                  isSelected
                    ? 'bg-indigo-100/90 dark:bg-indigo-500/25 text-indigo-700 dark:text-indigo-200'
                    : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-400'
                }`}
              >
                {formatPageBadge(doc.pageCount)}
              </span>
            </div>
            <div className="mt-1">
              <span className="inline-block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {doc.category}
              </span>
            </div>
          </div>
        </div>
      </button>
    );
  };

  return (
    <aside
      aria-label="Document library and indexing panel"
      className="w-full lg:w-[300px] shrink-0 bg-white dark:bg-[#0D1321] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-white/[0.08] flex flex-col lg:h-full overflow-y-auto"
    >
      {/* Active Document Card */}
      <div className="p-4 border-b border-slate-200 dark:border-white/[0.08]">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Active Document
          </h2>
        </div>

        {activeDocument ? (
          <div className="rounded-xl bg-slate-50/80 dark:bg-[#111827]/90 border border-slate-200 dark:border-white/[0.08] p-3.5 shadow-2xs">
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wide bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-400/25 shrink-0">
                PDF
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {activeDocument.category}
              </span>
            </div>

            <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug break-words [overflow-wrap:anywhere]">
              {activeDocument.title}
            </h3>

            {/* Compact horizontal metadata pills */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                {activeDocument.pageCount}{' '}
                {activeDocument.pageCount === 1 ? 'page' : 'pages'}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                {activeDocument.chunkCount}{' '}
                {activeDocument.chunkCount === 1 ? 'chunk' : 'chunks'}
              </span>

              {activeDocument.status === 'indexed' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-400/25 whitespace-nowrap">
                  <CheckCircle2
                    className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0"
                    aria-hidden="true"
                  />
                  Indexed &amp; Ready
                </span>
              )}

              {activeDocument.status === 'indexing' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-400/25 whitespace-nowrap">
                  <Loader2
                    className="w-3 h-3 text-indigo-600 dark:text-indigo-400 animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  Indexing...
                </span>
              )}

              {activeDocument.status === 'error' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-400/25 whitespace-nowrap">
                  <AlertCircle className="w-3 h-3 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
                  Index Failed
                </span>
              )}
            </div>

            {activeDocument.status === 'error' && (
              <button
                type="button"
                onClick={() => onRetryIndex(activeDocument.id)}
                className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 border border-indigo-200 dark:border-indigo-400/25 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Retry Indexing
              </button>
            )}

            <button
              type="button"
              onClick={onInspectDocument}
              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-white/[0.05] hover:bg-slate-50 dark:hover:bg-white/[0.1] border border-slate-200 dark:border-white/[0.08] shadow-2xs transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              Open Reader Panel
            </button>
          </div>
        ) : (
          <div className="h-28 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
            Loading document index...
          </div>
        )}
      </div>

      {/* Compact Dashed-Border PDF Upload Dropzone */}
      <div className="p-4 border-b border-slate-200 dark:border-white/[0.08]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (!isUploading) onTriggerUpload();
          }}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !isUploading) {
              e.preventDefault();
              onTriggerUpload();
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          aria-disabled={isUploading}
          className={`rounded-xl border border-dashed px-3.5 py-3.5 text-center transition-all cursor-pointer ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15'
              : 'border-slate-300 dark:border-white/[0.14] bg-slate-50/50 dark:bg-white/[0.02] hover:border-indigo-500 dark:hover:border-indigo-400/60 hover:bg-indigo-50/30 dark:hover:bg-indigo-500/[0.07]'
          } ${isUploading ? 'opacity-70 pointer-events-none' : ''}`}
        >
          <div className="mx-auto w-8 h-8 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/[0.1] shadow-2xs flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-2">
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <UploadCloud className="w-4 h-4" aria-hidden="true" />
            )}
          </div>
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
            {isUploading ? 'Parsing & Indexing PDF...' : 'Upload or drop PDF'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Max 15 MB · Page-level indexing
          </p>
        </div>

        {uploadError && (
          <div
            role="alert"
            className="mt-2.5 p-2.5 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2"
          >
            <AlertCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{uploadError}</span>
          </div>
        )}
      </div>

      {/* Document Library Lists */}
      <div className="p-4 flex-1 space-y-5">
        {uploadedDocs.length > 0 && (
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 px-1">
              Uploaded Documents
            </h3>
            <div className="space-y-1.5">{uploadedDocs.map(renderDocListItem)}</div>
          </div>
        )}

        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 px-1">
            Sample Policies
          </h3>
          <div className="space-y-1.5">{sampleDocs.map(renderDocListItem)}</div>
        </div>
      </div>

      {/* Bottom Info Note */}
      <div className="px-4 py-3.5 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02]">
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          Documents are split into ~500-token overlapping chunks and embedded locally via Gemini
          Embeddings.
        </p>
      </div>
    </aside>
  );
}
