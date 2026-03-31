/**
 * PDF Text Extraction Utility
 * Uses PDF.js to extract text from uploaded PDF files
 */

import * as pdfjsLib from "pdfjs-dist";

// Configure PDF.js worker - use local worker from node_modules
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export interface ExtractionResult {
  text: string;
  pageCount: number;
  metadata?: {
    title?: string;
    author?: string;
    subject?: string;
  };
}

/**
 * Extract text from a PDF file
 */
export async function extractTextFromPDF(
  file: File
): Promise<ExtractionResult> {
  try {
    // Convert file to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();

    // Load PDF document
    const loadingTask = pdfjsLib.getDocument({
      data: arrayBuffer,
    });

    const pdf = await loadingTask.promise;
    const pageCount = pdf.numPages;

    // Extract text from all pages
    const textPromises: Promise<string>[] = [];

    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      textPromises.push(extractPageText(pdf, pageNum));
    }

    const pageTexts = await Promise.all(textPromises);
    const fullText = pageTexts.join("\n\n");

    // Get metadata
    const metadata = await pdf.getMetadata();

    return {
      text: fullText.trim(),
      pageCount,
      metadata: {
        title: metadata.info?.Title || undefined,
        author: metadata.info?.Author || undefined,
        subject: metadata.info?.Subject || undefined,
      },
    };
  } catch (error) {
    console.error("PDF extraction error:", error);
    throw new Error(
      `Failed to extract text from PDF: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

/**
 * Extract text from a single PDF page
 */
async function extractPageText(
  pdf: pdfjsLib.PDFDocumentProxy,
  pageNum: number
): Promise<string> {
  const page = await pdf.getPage(pageNum);
  const textContent = await page.getTextContent();

  // Combine text items
  const texts = textContent.items.map((item: any) => {
    return item.str || "";
  });

  return texts.join(" ");
}

/**
 * Validate PDF file before processing
 */
export function validatePDFFile(file: File): {
  valid: boolean;
  error?: string;
} {
  // Check file type
  if (file.type !== "application/pdf") {
    return {
      valid: false,
      error: "File must be a PDF document",
    };
  }

  // Check file size (50MB limit)
  const maxSize = 50 * 1024 * 1024; // 50MB
  if (file.size > maxSize) {
    return {
      valid: false,
      error: "File size must be under 50MB",
    };
  }

  // Check if file is empty
  if (file.size === 0) {
    return {
      valid: false,
      error: "File is empty",
    };
  }

  return { valid: true };
}

