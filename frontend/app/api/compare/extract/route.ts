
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

    loadingTask = getDocument({
  data: pdfData,
  useSystemFonts: true,
  disableFontFace: true,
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

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();

      const pageText = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .filter(Boolean)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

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

    const extractedText = extractedPages
      .map(
        (page) =>
          `[Page ${page.page}]\n${page.text}`
      )
      .join("\n\n");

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

    return NextResponse.json({
      success: true,
      filename: file.name,
      pageCount: pdf.numPages,
      pagesProcessed: extractedPages.length,
      characterCount: totalCharacters,
      truncated,
      extractedPages,
      extractedText,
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
    if (loadingTask) {
      await loadingTask.destroy().catch(() => undefined);
    }
  }
}
