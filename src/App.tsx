import { AnimatePresence } from 'motion/react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { BenchmarkTab } from './components/BenchmarkTab.tsx';
import {
  CitationInspectorDrawer,
  type InspectorTarget,
} from './components/CitationInspectorDrawer.tsx';
import { DocumentSidebar } from './components/DocumentSidebar.tsx';
import { TopNav, type ActiveTab, type ThemeMode } from './components/TopNav.tsx';
import { QaWorkspace } from './components/QaWorkspace.tsx';
import type {
  BenchmarkQuestion,
  BenchmarkResultRow,
  ChatMessage,
  CooldownStatus,
  DocumentSummary,
  QueryResponse,
} from './types.ts';

function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem('clauseledger-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [activeTab, setActiveTab] = useState<ActiveTab>('qa');
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [activeDocId, setActiveDocId] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Per-document chat feeds
  const [chatsByDoc, setChatsByDoc] = useState<Record<string, ChatMessage[]>>({});
  const [isAsking, setIsAsking] = useState(false);

  // Per-document benchmark questions & results
  const [benchmarkQuestionsByDoc, setBenchmarkQuestionsByDoc] = useState<
    Record<string, BenchmarkQuestion[]>
  >({});
  const [benchmarkResultsByDoc, setBenchmarkResultsByDoc] = useState<
    Record<string, Record<number, BenchmarkResultRow>>
  >({});
  const [isBenchmarkRunning, setIsBenchmarkRunning] = useState(false);
  const [isGeneratingBenchmark, setIsGeneratingBenchmark] = useState(false);
  const [benchmarkPhase, setBenchmarkPhase] = useState<
    'idle' | 'generating' | 'embedding' | 'evaluating' | 'done' | 'cancelled'
  >('idle');
  const [benchmarkElapsedMsByDoc, setBenchmarkElapsedMsByDoc] = useState<Record<string, number>>(
    {}
  );
  const [benchmarkError, setBenchmarkError] = useState<string | null>(null);
  const [cooldownStatus, setCooldownStatus] = useState<CooldownStatus | null>(null);
  const [benchmarkEmbeddingMode, setBenchmarkEmbeddingMode] = useState<'gemini' | 'local'>('gemini');
  const benchmarkAbortRef = useRef<AbortController | null>(null);
  const benchmarkTimerRef = useRef<number | null>(null);
  const generationInFlightRef = useRef<Set<string>>(new Set());

  // 3rd-pane Slide-Over Live Citation Inspector state
  const [inspectorTarget, setInspectorTarget] = useState<InspectorTarget | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('clauseledger-theme', theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Poll live server cooldown status only while non-SSE requests are actively in flight
  useEffect(() => {
    const isNonStreamRequestActive = isAsking || isGeneratingBenchmark || isUploading;
    if (!isNonStreamRequestActive) {
      if (!isBenchmarkRunning) {
        setCooldownStatus(null);
      }
      return;
    }

    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch('/api/cooldown-status');
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as CooldownStatus;
        if (!cancelled) {
          setCooldownStatus(data.active ? data : null);
        }
      } catch {
        // Ignore transient polling errors
      }
    };

    const timer = window.setInterval(() => {
      void poll();
    }, 900);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isAsking, isGeneratingBenchmark, isUploading, isBenchmarkRunning]);

  const updateDocumentInList = useCallback((updated: DocumentSummary) => {
    setDocuments((prev) => {
      const exists = prev.some((d) => d.id === updated.id);
      if (exists) {
        return prev.map((d) => (d.id === updated.id ? updated : d));
      }
      return [...prev, updated];
    });
  }, []);

  const ensureIndexed = useCallback(
    async (docId: string) => {
      setDocuments((prev) =>
        prev.map((d) => (d.id === docId && d.status !== 'indexed' ? { ...d, status: 'indexing' } : d))
      );

      try {
        const res = await fetch(`/api/documents/${encodeURIComponent(docId)}/index`, {
          method: 'POST',
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to index document.');
        }
        updateDocumentInList(data.document as DocumentSummary);
      } catch (err) {
        setDocuments((prev) =>
          prev.map((d) => (d.id === docId ? { ...d, status: 'error' } : d))
        );
        console.error('Document indexing error:', err);
      }
    },
    [updateDocumentInList]
  );

  const loadBenchmarkQuestions = useCallback(async (docId: string) => {
    try {
      const res = await fetch(`/api/documents/${encodeURIComponent(docId)}/benchmark`);
      if (!res.ok) return;
      const data = (await res.json()) as { questions: BenchmarkQuestion[] };
      setBenchmarkQuestionsByDoc((prev) => ({ ...prev, [docId]: data.questions }));
    } catch (err) {
      console.error('Failed to fetch benchmark questions:', err);
    }
  }, []);

  // Load initial document catalog and index default document
  useEffect(() => {
    let mounted = true;
    fetch('/api/documents')
      .then((res) => res.json())
      .then((data: { documents: DocumentSummary[] }) => {
        if (!mounted || !Array.isArray(data.documents)) return;
        setDocuments(data.documents);
        const firstDoc = data.documents[0];
        if (firstDoc) {
          setActiveDocId(firstDoc.id);
          if (firstDoc.status !== 'indexed') {
            void ensureIndexed(firstDoc.id);
          }
          if (firstDoc.hasBenchmark) {
            void loadBenchmarkQuestions(firstDoc.id);
          }
        }
      })
      .catch((err) => {
        console.error('Failed to load documents:', err);
      });

    return () => {
      mounted = false;
    };
  }, [ensureIndexed, loadBenchmarkQuestions]);

  const activeDocument = documents.find((d) => d.id === activeDocId) ?? null;

  const handleGenerateBenchmark = useCallback(
    async (docId: string, forceRegenerate = false) => {
      if (generationInFlightRef.current.has(docId)) return;
      generationInFlightRef.current.add(docId);
      setIsGeneratingBenchmark(true);
      setBenchmarkError(null);

      if (forceRegenerate) {
        setBenchmarkResultsByDoc((prev) => ({ ...prev, [docId]: {} }));
        setBenchmarkElapsedMsByDoc((prev) => {
          const next = { ...prev };
          delete next[docId];
          return next;
        });
      }

      try {
        const res = await fetch(
          `/api/documents/${encodeURIComponent(docId)}/benchmark/generate`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ forceRegenerate }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to generate 15-question benchmark.');
        }
        setBenchmarkQuestionsByDoc((prev) => ({
          ...prev,
          [docId]: data.questions as BenchmarkQuestion[],
        }));
      } catch (err) {
        setBenchmarkError(
          err instanceof Error ? err.message : 'Unable to generate benchmark questions.'
        );
      } finally {
        generationInFlightRef.current.delete(docId);
        setIsGeneratingBenchmark(false);
      }
    },
    []
  );

  // Auto-generate 15 ground-truth questions when opening the Evaluation tab on an uploaded PDF
  useEffect(() => {
    if (
      activeTab === 'benchmark' &&
      activeDocument &&
      !activeDocument.isPreloaded &&
      activeDocument.status === 'indexed' &&
      !isBenchmarkRunning &&
      (!benchmarkQuestionsByDoc[activeDocument.id] ||
        benchmarkQuestionsByDoc[activeDocument.id].length === 0)
    ) {
      void handleGenerateBenchmark(activeDocument.id, false);
    }
  }, [
    activeTab,
    activeDocument,
    isBenchmarkRunning,
    benchmarkQuestionsByDoc,
    handleGenerateBenchmark,
  ]);

  const handleSelectDocument = useCallback(
    (docId: string) => {
      if (isBenchmarkRunning) {
        benchmarkAbortRef.current?.abort();
        if (benchmarkTimerRef.current !== null) {
          window.clearInterval(benchmarkTimerRef.current);
          benchmarkTimerRef.current = null;
        }
        setIsBenchmarkRunning(false);
        setBenchmarkPhase('idle');
      }
      setActiveDocId(docId);
      setInspectorTarget(null);
      setUploadError(null);
      setBenchmarkError(null);

      const target = documents.find((d) => d.id === docId);
      if (target) {
        if (target.status !== 'indexed') {
          void ensureIndexed(docId);
        }
        if (target.hasBenchmark && !benchmarkQuestionsByDoc[docId]) {
          void loadBenchmarkQuestions(docId);
        }
      }
    },
    [
      documents,
      ensureIndexed,
      loadBenchmarkQuestions,
      benchmarkQuestionsByDoc,
      isBenchmarkRunning,
    ]
  );

  const handleUploadFile = async (file: File) => {
    setUploadError(null);

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setUploadError('Please upload a valid .pdf file.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setUploadError('PDF file exceeds the 15 MB upload limit.');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to parse and index PDF.');
      }

      const uploadedDoc = data.document as DocumentSummary;
      updateDocumentInList(uploadedDoc);
      setActiveDocId(uploadedDoc.id);
      setInspectorTarget(null);
      setActiveTab('qa');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'PDF upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      void handleUploadFile(file);
    }
  };

  const handleTriggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleAskQuestion = async (questionText: string) => {
    if (!activeDocId) return;
    const docId = activeDocId;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: questionText,
      timestamp: new Date().toISOString(),
    };

    setChatsByDoc((prev) => ({
      ...prev,
      [docId]: [...(prev[docId] ?? []), userMsg],
    }));

    setIsAsking(true);

    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: docId, question: questionText }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Query failed.');
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: (data as QueryResponse).answer,
        timestamp: new Date().toISOString(),
        response: data as QueryResponse,
      };

      setChatsByDoc((prev) => ({
        ...prev,
        [docId]: [...(prev[docId] ?? []), assistantMsg],
      }));
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        text: '',
        timestamp: new Date().toISOString(),
        error: err instanceof Error ? err.message : 'Unable to reach server.',
      };
      setChatsByDoc((prev) => ({
        ...prev,
        [docId]: [...(prev[docId] ?? []), errorMsg],
      }));
    } finally {
      setIsAsking(false);
    }
  };

  const handleClearChat = () => {
    if (!activeDocId) return;
    setChatsByDoc((prev) => ({ ...prev, [activeDocId]: [] }));
  };

  const handleRunBenchmark = async () => {
    if (!activeDocId) return;
    const docId = activeDocId;
    const doc = documents.find((d) => d.id === docId);
    const existingQuestions = benchmarkQuestionsByDoc[docId] ?? [];

    // For preloaded docs, ensure static questions are loaded before streaming
    if (doc?.isPreloaded && existingQuestions.length === 0) {
      const res = await fetch(`/api/documents/${encodeURIComponent(docId)}/benchmark`);
      if (res.ok) {
        const data = (await res.json()) as { questions: BenchmarkQuestion[] };
        setBenchmarkQuestionsByDoc((prev) => ({ ...prev, [docId]: data.questions }));
      }
    }

    const controller = new AbortController();
    benchmarkAbortRef.current = controller;

    const startedAt = performance.now();
    const needsGeneration = !doc?.isPreloaded && existingQuestions.length === 0;
    setBenchmarkError(null);
    setIsBenchmarkRunning(true);
    setBenchmarkPhase(needsGeneration ? 'generating' : 'embedding');
    setBenchmarkResultsByDoc((prev) => ({ ...prev, [docId]: {} }));
    setBenchmarkElapsedMsByDoc((prev) => ({ ...prev, [docId]: 0 }));

    if (benchmarkTimerRef.current !== null) {
      window.clearInterval(benchmarkTimerRef.current);
    }
    benchmarkTimerRef.current = window.setInterval(() => {
      setBenchmarkElapsedMsByDoc((prev) => ({
        ...prev,
        [docId]: Math.round(performance.now() - startedAt),
      }));
    }, 100);

    try {
      const res = await fetch(`/api/documents/${encodeURIComponent(docId)}/benchmark/stream`, {
        method: 'POST',
        signal: controller.signal,
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({ error: 'Failed to start evaluation.' }));
        throw new Error(errBody.error || 'Failed to start evaluation.');
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error('Streaming response body unavailable.');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const rawEvent of events) {
          const dataLine = rawEvent
            .split('\n')
            .find((line) => line.startsWith('data: '));
          if (!dataLine) continue;

          const payload = JSON.parse(dataLine.slice(6)) as
            | { type: 'questions_generated'; questions: BenchmarkQuestion[] }
            | { type: 'cooldown'; cooldown: CooldownStatus }
            | { type: 'cooldown_cleared' }
            | {
                type: 'embeddings_ready';
                total: number;
                shortCircuited: number;
                embeddingMode?: 'gemini' | 'local';
              }
            | { type: 'result'; result: BenchmarkResultRow }
            | { type: 'done'; elapsedMs: number; completed: number }
            | { type: 'error'; error: string };

          if (payload.type === 'questions_generated') {
            setCooldownStatus(null);
            setBenchmarkQuestionsByDoc((prev) => ({
              ...prev,
              [docId]: payload.questions,
            }));
            setBenchmarkPhase('embedding');
          } else if (payload.type === 'cooldown') {
            setCooldownStatus(payload.cooldown);
          } else if (payload.type === 'cooldown_cleared') {
            setCooldownStatus(null);
          } else if (payload.type === 'embeddings_ready') {
            setCooldownStatus(null);
            if (payload.embeddingMode) {
              setBenchmarkEmbeddingMode(payload.embeddingMode);
            }
            setBenchmarkPhase('evaluating');
          } else if (payload.type === 'result') {
            setCooldownStatus(null);
            const row = payload.result;
            setBenchmarkResultsByDoc((prev) => ({
              ...prev,
              [docId]: {
                ...(prev[docId] ?? {}),
                [row.id]: row,
              },
            }));
          } else if (payload.type === 'done') {
            setCooldownStatus(null);
            setBenchmarkPhase('done');
            setBenchmarkElapsedMsByDoc((prev) => ({
              ...prev,
              [docId]: Math.round(performance.now() - startedAt),
            }));
          } else if (payload.type === 'error') {
            setCooldownStatus(null);
            throw new Error(payload.error);
          }
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setBenchmarkPhase('cancelled');
      } else {
        setBenchmarkPhase('idle');
        setBenchmarkError(
          err instanceof Error ? err.message : 'Benchmark run encountered an error.'
        );
      }
    } finally {
      if (benchmarkTimerRef.current !== null) {
        window.clearInterval(benchmarkTimerRef.current);
        benchmarkTimerRef.current = null;
      }
      setBenchmarkElapsedMsByDoc((prev) => ({
        ...prev,
        [docId]: Math.round(performance.now() - startedAt),
      }));
      setIsBenchmarkRunning(false);
      setCooldownStatus(null);
      benchmarkAbortRef.current = null;
    }
  };

  const handleStopBenchmark = () => {
    benchmarkAbortRef.current?.abort();
  };

  return (
    <div className="h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#090D16] text-slate-900 dark:text-slate-100 overflow-hidden transition-colors duration-200">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleFileInputChange}
        className="hidden"
        aria-hidden="true"
      />

      <TopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <DocumentSidebar
          documents={documents}
          activeDocument={activeDocument}
          onSelectDocument={handleSelectDocument}
          onRetryIndex={ensureIndexed}
          onUploadFile={handleUploadFile}
          onTriggerUpload={handleTriggerUpload}
          onInspectDocument={() => setInspectorTarget({ pageNumber: 1 })}
          isUploading={isUploading}
          uploadError={uploadError}
        />

        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {activeTab === 'qa' ? (
            <QaWorkspace
              activeDocument={activeDocument}
              messages={chatsByDoc[activeDocId] ?? []}
              isAsking={isAsking}
              cooldownStatus={cooldownStatus}
              onAskQuestion={handleAskQuestion}
              onClearChat={handleClearChat}
              onInspectCitation={(target) => setInspectorTarget(target)}
            />
          ) : (
            <BenchmarkTab
              activeDocument={activeDocument}
              questions={benchmarkQuestionsByDoc[activeDocId] ?? []}
              resultsByQuestionId={benchmarkResultsByDoc[activeDocId] ?? {}}
              isRunning={isBenchmarkRunning}
              isGenerating={isGeneratingBenchmark}
              benchmarkPhase={benchmarkPhase}
              elapsedMs={benchmarkElapsedMsByDoc[activeDocId] ?? null}
              benchmarkError={benchmarkError}
              cooldownStatus={cooldownStatus}
              embeddingMode={benchmarkEmbeddingMode}
              onRunBenchmark={handleRunBenchmark}
              onRegenerateBenchmark={() => {
                if (activeDocId) void handleGenerateBenchmark(activeDocId, true);
              }}
              onStopBenchmark={handleStopBenchmark}
              onInspectCitation={(target) => setInspectorTarget(target)}
            />
          )}
        </main>

        <AnimatePresence>
          {inspectorTarget && activeDocument && (
            <CitationInspectorDrawer
              key={activeDocument.id}
              documentId={activeDocument.id}
              target={inspectorTarget}
              onClose={() => setInspectorTarget(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
