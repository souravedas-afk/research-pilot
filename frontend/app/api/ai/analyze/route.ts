
import { NextResponse } from "next/server";



const MAX_INPUT_LENGTH = 20000;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const prompt =
      typeof body.prompt === "string" ? body.prompt.trim() : "";

    if (!prompt) {
      return NextResponse.json(
        { error: "Please provide a research question or text." },
        { status: 400 }
      );
    }

    if (prompt.length > MAX_INPUT_LENGTH) {
      return NextResponse.json(
        { error: "Input is too long. Maximum length is 20,000 characters." },
        { status: 413 }
      );
    }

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
      content:
        "You are Research Pilot, an academic research assistant. " +
        "Provide accurate, structured and evidence-conscious academic analysis. " +
        "Do not invent research findings, statistics, references or citations. " +
        "Clearly identify information that is missing or uncertain. " +
        "Use headings and clear explanations where appropriate.",
    },
    {
      role: "user",
      content: "/no_think\n" + prompt,
    },
  ],
  stream: false,
think: false,
options: {
  num_ctx: 4096,
  num_predict: 1200,
  temperature: 0.2,
},
}),

      signal: AbortSignal.timeout(180000),
    });

    if (!ollamaResponse.ok) {
      const errorText = await ollamaResponse.text();

      console.error("Ollama error:", errorText);

      return NextResponse.json(
        { error: "The local AI model could not process your request." },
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
        { error: "The AI model returned an empty response." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      model,
      answer,
    });
  } catch (error) {
    console.error("AI analysis error:", error);

    const message =
      error instanceof Error ? error.message : "";

    const isTimeout =
      message.includes("timeout") ||
      message.includes("aborted");

    return NextResponse.json(
      {
        error: isTimeout
          ? "The AI request timed out. Try a shorter question."
          : "Unable to connect to the local AI service. Check that Ollama is running.",
      },
      { status: isTimeout ? 504 : 503 }
    );
  }
}

