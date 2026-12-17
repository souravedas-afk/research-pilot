
import { NextResponse } from "next/server";
import * as mammoth from "mammoth";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";



const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_TEXT_LENGTH = 100000;
const MAX_PDF_PAGES = 200;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a document." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "The uploaded document is empty." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Please upload a document smaller than 15 MB." },
        { status: 413 }
      );
    }

    const extension = file.name
      .split(".")
      .pop()
      ?.toLowerCase();

    if (
      !extension ||
      !["pdf", "docx", "txt"].includes(extension)
    ) {
      return NextResponse.json(
        { error: "Only PDF, DOCX and TXT files are supported." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    let extractedText = "";
    let pageCount: number | null = null;
    let pagesRead: number | null = null;

    // PDF EXTRACTION
    if (extension === "pdf") {
      const loadingTask = getDocument({
        data: new Uint8Array(buffer),
        useSystemFonts: true,
      });

      const pdf = await loadingTask.promise;

      pageCount = pdf.numPages;
      pagesRead = Math.min(pageCount, MAX_PDF_PAGES);

      const pageTexts: string[] = [];

      for (let pageNumber = 1; pageNumber <= pagesRead; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();

        const pageText = content.items
          .map(item => "str" in item ? item.str : "")
          .filter(Boolean)
          .join(" ");

        pageTexts.push(
          `\n\n[PAGE ${pageNumber}]\n${pageText}`
        );

        page.cleanup();

        extractedText = pageTexts.join("");

        if (extractedText.length >= MAX_TEXT_LENGTH) {
          break;
        }
      }

      await loadingTask.destroy();
    }

    // DOCX EXTRACTION
    else if (extension === "docx") {
      const result = await mammoth.extractRawText({
        buffer,
      });

      extractedText = result.value;
    }

    // TXT EXTRACTION
    else if (extension === "txt") {
      extractedText = new TextDecoder("utf-8").decode(buffer);
    }

    extractedText = extractedText
      .replace(/\r\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    if (!extractedText) {
      return NextResponse.json(
        {
          error:
            extension === "pdf"
              ? "No selectable text was found in this PDF. It may be a scanned document requiring OCR."
              : "No readable text was found in the document.",
        },
        { status: 422 }
      );
    }

    const truncated = extractedText.length > MAX_TEXT_LENGTH;

    extractedText = extractedText.slice(0, MAX_TEXT_LENGTH);

    return NextResponse.json({
      success: true,
      fileName: file.name,
      fileType: extension.toUpperCase(),
      text: extractedText,
      characterCount: extractedText.length,
      pageCount,
      pagesRead,
      truncated,
      message: truncated
        ? "Document extracted successfully. The extracted text was limited to 100,000 characters."
        : "Document extracted successfully.",
    });

  } catch (error) {
    console.error("Document extraction error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to extract document text.",
      },
      { status: 500 }
    );
  }
}
