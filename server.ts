import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractPagesFromPdfBuffer } from './server/pdfExtractor.ts';
import {
  addUploadedPdfDocument,
  ensureDocumentIndexed,
  evaluateBenchmarkQuestion,
  generateBenchmarkForDocument,
  getCooldownStatus,
  getDocumentBenchmark,
  getDocumentPages,
  initializePreloadedDocuments,
  listDocuments,
  queryDocument,
  runBenchmarkStream,
  SIMILARITY_THRESHOLD,
} from './server/ragEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const isPdfMime =
      file.mimetype === 'application/pdf' || file.mimetype === 'application/x-pdf';
    const hasPdfExt = file.originalname.toLowerCase().endsWith('.pdf');
    if (isPdfMime || hasPdfExt) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF (.pdf) documents are supported.'));
    }
  },
});

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : 'An unexpected server error occurred.';

  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        'Gemini API authorization failed. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota exceeded. Please wait briefly or check your key in Settings > Secrets.',
    };
  }
  if (raw.includes('not found')) {
    return { status: 404, message: raw };
  }
  if (
    raw.includes('Only PDF') ||
    raw.includes('Invalid PDF') ||
    raw.includes('No selectable text') ||
    raw.includes('File too large')
  ) {
    return { status: 400, message: raw };
  }
  return { status: 500, message: raw };
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '1mb' }));

  initializePreloadedDocuments();

  // Warm-index the default preloaded handbook in the background if key is present
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') {
    ensureDocumentIndexed('employee-handbook-2026').catch((err) => {
      console.error('Background warmup indexing failed:', err instanceof Error ? err.message : err);
    });
  }

  // List all documents (preloaded + uploaded)
  app.get('/api/documents', (_req: Request, res: Response) => {
    res.json({
      documents: listDocuments(),
      similarityThreshold: SIMILARITY_THRESHOLD,
    });
  });

  // Expose live Gemini rate-limit cooldown status for subtle UI status pills
  app.get('/api/cooldown-status', (_req: Request, res: Response) => {
    res.json(getCooldownStatus());
  });

  // Trigger or verify in-memory embedding index for a document
  app.post('/api/documents/:id/index', async (req: Request, res: Response) => {
    try {
      const docId = String(req.params.id || '').trim();
      if (!docId || docId.length > 80) {
        res.status(400).json({ error: 'Invalid document ID.' });
        return;
      }
      const summary = await ensureDocumentIndexed(docId);
      res.json({ document: summary });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Inspect raw extracted pages for source verification
  app.get('/api/documents/:id/pages', (req: Request, res: Response) => {
    try {
      const docId = String(req.params.id || '').trim();
      const data = getDocumentPages(docId);
      res.json(data);
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Upload and index a PDF policy/contract page-by-page
  app.post('/api/documents/upload', (req: Request, res: Response, next: NextFunction) => {
    upload.single('file')(req, res, async (uploadErr: unknown) => {
      if (uploadErr) {
        const { status, message } = formatApiError(uploadErr);
        res.status(status).json({ error: message });
        return;
      }

      try {
        if (!req.file || !req.file.buffer) {
          res.status(400).json({ error: 'No PDF file was uploaded.' });
          return;
        }

        const pages = await extractPagesFromPdfBuffer(req.file.buffer);
        const summary = await addUploadedPdfDocument(req.file.originalname, pages);
        res.status(201).json({ document: summary });
      } catch (err) {
        const { status, message } = formatApiError(err);
        res.status(status).json({ error: message });
      }
    });
    void next;
  });

  // Ask a grounded question against the active document
  app.post('/api/query', async (req: Request, res: Response) => {
    try {
      const { documentId, question } = req.body as {
        documentId?: unknown;
        question?: unknown;
      };

      if (typeof documentId !== 'string' || !documentId.trim() || documentId.length > 80) {
        res.status(400).json({ error: 'A valid documentId is required.' });
        return;
      }
      if (typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'Please enter a non-empty question.' });
        return;
      }
      const trimmedQuestion = question.trim();
      if (trimmedQuestion.length > 1000) {
        res.status(400).json({ error: 'Question must be 1,000 characters or fewer.' });
        return;
      }

      const result = await queryDocument(documentId.trim(), trimmedQuestion);
      res.json(result);
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Get 15-question benchmark suite for a document
  app.get('/api/documents/:id/benchmark', (req: Request, res: Response) => {
    try {
      const docId = String(req.params.id || '').trim();
      const questions = getDocumentBenchmark(docId);
      res.json({ questions });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Dynamically generate (or regenerate) a 15-question ground-truth benchmark for any uploaded PDF
  app.post('/api/documents/:id/benchmark/generate', async (req: Request, res: Response) => {
    try {
      const docId = String(req.params.id || '').trim();
      if (!docId || docId.length > 80) {
        res.status(400).json({ error: 'Invalid document ID.' });
        return;
      }
      const { forceRegenerate } = (req.body ?? {}) as { forceRegenerate?: unknown };
      const questions = await generateBenchmarkForDocument(docId, forceRegenerate === true);
      res.json({ questions });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Stream all 15 benchmark evaluations via SSE (parallel batch embeddings + concurrency-5 pool)
  app.post('/api/documents/:id/benchmark/stream', async (req: Request, res: Response) => {
    const docId = String(req.params.id || '').trim();
    if (!docId || docId.length > 80) {
      res.status(400).json({ error: 'Invalid document ID.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const abortController = new AbortController();
    req.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    const writeEvent = (payload: unknown) => {
      if (!res.writableEnded && !abortController.signal.aborted) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      await runBenchmarkStream(docId, (event) => writeEvent(event), abortController.signal);
    } catch (err) {
      if (!abortController.signal.aborted) {
        const { message } = formatApiError(err);
        writeEvent({ type: 'error', error: message });
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Evaluate a single benchmark question through the real RAG pipeline
  app.post('/api/documents/:id/benchmark/evaluate', async (req: Request, res: Response) => {
    try {
      const docId = String(req.params.id || '').trim();
      const { questionId } = req.body as { questionId?: unknown };

      if (typeof questionId !== 'number' || !Number.isInteger(questionId) || questionId < 1 || questionId > 50) {
        res.status(400).json({ error: 'A valid integer questionId is required.' });
        return;
      }

      const row = await evaluateBenchmarkQuestion(docId, questionId);
      res.json({ result: row });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Mount Vite middleware in development or static dist/ in production
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*path}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClauseLedger server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
