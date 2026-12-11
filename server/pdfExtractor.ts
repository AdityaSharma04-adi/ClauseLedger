import type { DocumentPage } from '../src/types.ts';

const MAX_PDF_PAGES = 200;
const MAX_TOTAL_CHARS = 1_500_000;

interface PdfTextItem {
  str?: string;
  transform?: number[];
  hasEOL?: boolean;
}

function inferSectionTitle(pageText: string, pageNumber: number): string {
  const lines = pageText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length >= 4 && line.length <= 95);

  const headingCandidate = lines.find(
    (line) =>
      /^(section|article|chapter|part|appendix|\d+\.(\d+)?)\b/i.test(line) ||
      (/^[A-Z0-9][A-Za-z0-9\s,&:/()\-–—]{3,80}$/.test(line) && !line.endsWith('.'))
  );

  if (headingCandidate) {
    return headingCandidate.slice(0, 88);
  }
  return `Page ${pageNumber}`;
}

export async function extractPagesFromPdfBuffer(buffer: Buffer): Promise<DocumentPage[]> {
  // Verify PDF magic header (%PDF-)
  if (buffer.length < 5 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new Error('Invalid PDF file format. Please upload a valid .pdf document.');
  }

  // Dynamic import of pdfjs-dist legacy ESM build for Node.js compatibility
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    disableFontFace: true,
    useWorkerFetch: false,
  });

  const pdfDoc = await loadingTask.promise;

  try {
    const totalPages = Math.min(pdfDoc.numPages, MAX_PDF_PAGES);
    const pages: DocumentPage[] = [];
    let accumulatedChars = 0;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const items = textContent.items as PdfTextItem[];

      const lines: string[] = [];
      let currentLine = '';
      let lastY: number | null = null;

      for (const item of items) {
        const text = typeof item.str === 'string' ? item.str : '';
        if (!text) continue;

        const y = Array.isArray(item.transform) && item.transform.length >= 6 ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.trim()) {
            lines.push(currentLine.trim());
          }
          currentLine = text;
        } else {
          if (currentLine && !currentLine.endsWith(' ') && !text.startsWith(' ')) {
            currentLine += ' ';
          }
          currentLine += text;
        }

        if (item.hasEOL) {
          if (currentLine.trim()) {
            lines.push(currentLine.trim());
          }
          currentLine = '';
          lastY = null;
        } else if (y !== null) {
          lastY = y;
        }
      }

      if (currentLine.trim()) {
        lines.push(currentLine.trim());
      }

      const cleanedText = lines
        .join('\n')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

      if (cleanedText.length > 0) {
        accumulatedChars += cleanedText.length;
        if (accumulatedChars > MAX_TOTAL_CHARS) {
          break;
        }
        pages.push({
          pageNumber: pageNum,
          sectionTitle: inferSectionTitle(cleanedText, pageNum),
          content: cleanedText,
        });
      }
    }

    if (pages.length === 0) {
      throw new Error(
        'No selectable text could be extracted from this PDF. Scanned image-only PDFs require OCR before indexing.'
      );
    }

    return pages;
  } finally {
    await loadingTask.destroy();
  }
}
