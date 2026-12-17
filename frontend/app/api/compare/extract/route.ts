
import { NextResponse } from "next/server";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";



const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_PAGES = 150;
const MAX_TEXT_LENGTH = 180000;

export async function POST(request: Request) {
  let loadingTask: ReturnType<typeof getDocument> | undefined;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a PDF file." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "The uploaded PDF is empty." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "PDF size must not exceed 25 MB." },
        { status: 413 }
      );
    }

    const buffer = await file.arrayBuffer();
    const pdfData = new Uint8Array(buffer);

    const header = new TextDecoder().decode(
      pdfData.subarray(0, 1024)
    );

    if (!header.includes("%PDF-")) {
      return NextResponse.json(
        { error: "The uploaded file is not a valid PDF." },
        { status: 400 }
      );
    }

    // Initialize PDF.js
    loadingTask = getDocument({
      data: pdfData,
      useSystemFonts: true,
    });

    const pdf = await loadingTask.promise;

    if (pdf.numPages > MAX_PAGES) {
      return NextResponse.json(
        {
          error: `This PDF contains ${pdf.numPages} pages. Maximum supported pages: ${MAX_PAGES}.`,
        },
        { status: 413 }
      );
    }

    const extractedPages: {
      page: number;
      text: string;
    }[] = [];

    let totalCharacters = 0;
    let truncated = false;

    // Extract text page by page
    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {
      const page = await pdf.getPage(pageNumber);

      let pageText = "";

      try {
        const content = await page.getTextContent();

        pageText = content.items
          .map((item) => ("str" in item ? item.str : ""))
          .filter(Boolean)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
      } finally {
        page.cleanup();
      }

      const remaining = MAX_TEXT_LENGTH - totalCharacters;

      if (pageText.length > remaining) {
        extractedPages.push({
          page: pageNumber,
          text: pageText.slice(0, Math.max(0, remaining)),
        });

        totalCharacters += Math.max(0, remaining);
        truncated = true;
        break;
      }

      extractedPages.push({
        page: pageNumber,
        text: pageText,
      });

      totalCharacters += pageText.length;
    }

    // Combine extracted pages
    const extractedText = extractedPages
      .map(
        (page) =>
          `[Page ${page.page}]\n${page.text}`
      )
      .join("\n\n");

    // Validate extracted content
    if (extractedText.trim().length < 150) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Very little readable text was found. This PDF may be scanned or image-based. OCR processing will be needed.",
          filename: file.name,
          pageCount: pdf.numPages,
        },
        { status: 422 }
      );
    }

    // Successful extraction
    return NextResponse.json({
      success: true,

      // Frontend-compatible fields
      fileName: file.name,
      fileType: "PDF",
      text: extractedText,
      characterCount: totalCharacters,
      pageCount: pdf.numPages,
      pagesRead: extractedPages.length,
      truncated,

      // Additional extraction details
      filename: file.name,
      pagesProcessed: extractedPages.length,
      extractedPages,
      extractedText,

      message: truncated
        ? "PDF extracted successfully. Some content was omitted because of the processing limit."
        : "PDF text extracted successfully.",

      warning: truncated
        ? "The extracted text reached the processing limit. Some content was omitted."
        : null,
    });

  } catch (error) {
    console.error("PDF extraction error:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Unable to extract PDF text.",
      },
      { status: 500 }
    );

  } finally {
    // Always release PDF.js resources
    if (loadingTask) {
      await loadingTask.destroy().catch(() => undefined);
    }
  }
}

