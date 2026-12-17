
import { NextResponse } from "next/server";

const MAX_PAPER_CONTEXT = 14000;
const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 4000;

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const paper = body.paper;
    const messages = body.messages;

    if (!paper || typeof paper !== "object") {
      return NextResponse.json(
        { error: "Please select a research paper." },
        { status: 400 }
      );
    }

    const title =
      typeof paper.title === "string"
        ? paper.title.trim().slice(0, 1000)
        : "";

    if (!title) {
      return NextResponse.json(
        { error: "The selected paper has no valid title." },
        { status: 400 }
      );
    }

    const abstract =
      typeof paper.abstract === "string"
        ? paper.abstract.slice(0, MAX_PAPER_CONTEXT)
        : "";

    const authors = Array.isArray(paper.authors)
      ? paper.authors
          .filter((author: unknown) => typeof author === "string")
          .slice(0, 30)
          .join(", ")
      : "";

    const year =
      typeof paper.year === "number"
        ? String(paper.year)
        : "Not available";

    const journal =
      typeof paper.journal === "string"
        ? paper.journal.slice(0, 500)
        : "Not available";

    const doi =
      typeof paper.doi === "string"
        ? paper.doi.slice(0, 500)
        : "Not available";

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Please enter a question." },
        { status: 400 }
      );
    }

    if (messages.length > MAX_MESSAGES) {
      return NextResponse.json(
        { error: "Too many conversation messages. Please start a new chat." },
        { status: 400 }
      );
    }

    const safeMessages: ChatMessage[] = [];

    for (const message of messages) {
      if (
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        !message.content.trim()
      ) {
        return NextResponse.json(
          { error: "Invalid conversation message." },
          { status: 400 }
        );
      }

      if (message.content.length > MAX_MESSAGE_LENGTH) {
        return NextResponse.json(
          { error: "A message exceeds the maximum length." },
          { status: 413 }
        );
      }

      safeMessages.push({
        role: message.role,
        content: message.content.trim(),
      });
    }

    if (safeMessages[safeMessages.length - 1].role !== "user") {
      return NextResponse.json(
        { error: "The latest message must be a user question." },
        { status: 400 }
      );
    }

    const paperContext = `
SELECTED RESEARCH PAPER

Title: ${title}
Authors: ${authors || "Not available"}
Publication year: ${year}
Journal: ${journal}
DOI: ${doi}

ABSTRACT:
${abstract || "No abstract is available."}
`;

    const systemPrompt = `
You are Research Pilot, an intelligent academic research assistant.

You are answering questions about one selected research paper.

PAPER INFORMATION:
${paperContext}

IMPORTANT RESEARCH RULES:

1. Use the supplied paper information as your primary evidence.
2. The available source currently contains paper metadata and its abstract, not necessarily the complete publication.
3. Never pretend that you have read the full paper when only its abstract is available.
4. Clearly explain when a question cannot be answered from the available material.
5. Never invent methodology, sample sizes, findings, statistics, quotations or references.
6. Distinguish the authors' reported findings from your own interpretation.
7. Explain difficult academic concepts in understandable language.
8. Use examples when they genuinely help understanding.
9. Maintain the context of previous questions in this conversation.
10. If the user asks something unrelated to the paper, answer helpfully but distinguish general knowledge from paper-specific evidence.

Use professional but natural academic language.

When appropriate, organize answers using headings and bullet points.
`;

    const baseUrl =
      process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";

    const model = process.env.OLLAMA_MODEL || "qwen3:4b";

    const ollamaResponse = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          ...safeMessages,
        ],
        stream: false,
      }),
      signal: AbortSignal.timeout(180000),
    });

    if (!ollamaResponse.ok) {
      console.error(
        "Ollama chat error:",
        await ollamaResponse.text()
      );

      return NextResponse.json(
        { error: "The local AI model could not process your question." },
        { status: 502 }
      );
    }

    const data = await ollamaResponse.json();

    const rawAnswer = data.message?.content || "";

    const answer = rawAnswer
      .replace(/^[\s\S]*?<\/think>/i, "")
      .replace(/<think>[\s\S]*?<\/think>/gi, "")
      .trim();

    if (!answer) {
      return NextResponse.json(
        { error: "The AI returned an empty response." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      model,
      answer,
      sourceType: abstract
        ? "abstract_and_metadata"
        : "metadata_only",
    });
  } catch (error) {
    console.error("Research Pilot chat error:", error);

    const message =
      error instanceof Error ? error.message : "";

    const isTimeout =
      message.includes("timeout") ||
      message.includes("aborted");

    return NextResponse.json(
      {
        error: isTimeout
          ? "The AI request timed out. Please try a shorter question."
          : "Unable to connect to Ollama. Check that your local AI service is running.",
      },
      { status: isTimeout ? 504 : 503 }
    );
  }
}
