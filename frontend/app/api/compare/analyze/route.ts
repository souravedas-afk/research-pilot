
import { NextResponse } from "next/server";

type PaperInput = {
  id: string;
  title: string;
  authors?: string[];
  year?: number | null;
  journal?: string;
  doi?: string | null;
  abstract?: string;
  citationCount?: number;
  isOpenAccess?: boolean;
  publicationType?: string;
};

const MAX_PAPERS = 4;
const MAX_ABSTRACT_LENGTH = 20000;

const criteria = [
  {
    id: "researchObjectives",
    title: "Research Objectives",
  },
  {
    id: "methodology",
    title: "Methodology",
  },
  {
    id: "keyFindings",
    title: "Key Findings",
  },
  {
    id: "limitations",
    title: "Limitations",
  },
  {
    id: "futureResearch",
    title: "Future Research",
  },
  {
    id: "researchGaps",
    title: "Research Gaps",
  },
];

function parseAIResponse(raw: string) {
  const cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start < 0 || end <= start) {
    throw new Error(
      "AI returned an invalid JSON response."
    );
  }

  return JSON.parse(cleaned.slice(start, end + 1));
}

function normalizeAnswer(value: any) {
  const answer =
    typeof value?.answer === "string"
      ? value.answer.trim()
      : "";

  return {
    answer: answer || "Not specified in paper.",
    // Abstracts do not provide reliable PDF page references.
    evidencePages: [],
  };
}

function createEmptyAnalysis() {
  return {
    researchObjectives: normalizeAnswer(null),
    methodology: normalizeAnswer(null),
    keyFindings: normalizeAnswer(null),
    limitations: normalizeAnswer(null),
    futureResearch: normalizeAnswer(null),
    researchGaps: normalizeAnswer(null),
  };
}

async function analyzePaper(
  paper: PaperInput,
  model: string,
  baseUrl: string
) {
  const systemPrompt = `
You are Research Pilot, an expert academic research analyst.

Analyze one academic research publication using ONLY
its saved abstract and publication metadata.

Produce answers for exactly these six dimensions:

1. Research Objectives
2. Methodology
3. Key Findings
4. Limitations
5. Future Research
6. Research Gaps

IMPORTANT ACADEMIC RULES:

- Write in clear, formal academic English.
- Give meaningful and informative answers.
- Use only information supported by the supplied abstract
  and publication metadata.
- Do not invent findings, statistics, methodologies,
  author statements or research contributions.
- Do not assume that an abstract describes the entire paper.
- Research objectives should reflect the stated research aims.
- Methodology should describe only methods explicitly
  identified in the available information.
- Key findings must reflect reported results.
- Limitations must be explicitly acknowledged by the authors.
- Future research must reflect directions suggested by authors.
- Research gaps may include carefully reasoned analytical
  inferences, but clearly label them as inferred.
- Do not present an inferred gap as an author statement.
- If information is insufficient, write:
  "Not specified in paper. The saved abstract does not
  provide enough information to establish this."
- Do not invent page numbers or citations.
- Do not compare this paper with another paper.
- Do not add additional dimensions.
- Keep answers concise but academically meaningful.
- Return valid JSON only, without Markdown fences.

Return this exact JSON structure:

{
  "researchObjectives": {
    "answer": "Academic explanation"
  },
  "methodology": {
    "answer": "Academic explanation"
  },
  "keyFindings": {
    "answer": "Academic explanation"
  },
  "limitations": {
    "answer": "Academic explanation"
  },
  "futureResearch": {
    "answer": "Academic explanation"
  },
  "researchGaps": {
    "answer": "Academic explanation"
  }
}
`;

  const userPrompt = `
ANALYZE THIS SAVED RESEARCH PUBLICATION

TITLE:
${paper.title}

AUTHORS:
${paper.authors?.join(", ") || "Not available"}

PUBLICATION YEAR:
${paper.year ?? "Not available"}

JOURNAL:
${paper.journal || "Not available"}

DOI:
${paper.doi || "Not available"}

PUBLICATION TYPE:
${paper.publicationType || "Not available"}

OPEN ACCESS:
${paper.isOpenAccess ? "Yes" : "Not confirmed"}

CITATION COUNT:
${paper.citationCount ?? "Not available"}

SAVED ABSTRACT:

${paper.abstract?.trim() || "No abstract available."}

Analyze the publication based on the available information.

Remember:
Do not invent information that the abstract does not establish.
Distinguish explicit author statements from analytical inferences.
Return the six requested dimensions in valid JSON.
`;

  const response = await fetch(
    `${baseUrl}/api/chat`,
    {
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
          {
            role: "user",
            content: "/no_think\n" + userPrompt,
          },
        ],
        stream: false,
        think: false,
        format: "json",
        options: {
          num_ctx: 8192,
          num_predict: 1400,
          temperature: 0.1,
        },
      }),
      signal: AbortSignal.timeout(180000),
    }
  );

  if (!response.ok) {
    throw new Error(
      `AI analysis failed for "${paper.title}" (${response.status}).`
    );
  }

  const data = await response.json();

  const raw = data.message?.content || "";

  if (!raw.trim()) {
    throw new Error(
      `AI returned an empty response for "${paper.title}".`
    );
  }

  const parsed = parseAIResponse(raw);

  return {
    researchObjectives: normalizeAnswer(
      parsed.researchObjectives
    ),
    methodology: normalizeAnswer(
      parsed.methodology
    ),
    keyFindings: normalizeAnswer(
      parsed.keyFindings
    ),
    limitations: normalizeAnswer(
      parsed.limitations
    ),
    futureResearch: normalizeAnswer(
      parsed.futureResearch
    ),
    researchGaps: normalizeAnswer(
      parsed.researchGaps
    ),
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const rawPapers = body?.papers;

    if (
      !Array.isArray(rawPapers) ||
      rawPapers.length < 2 ||
      rawPapers.length > MAX_PAPERS
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Please provide between 2 and 4 research papers.",
        },
        { status: 400 }
      );
    }

    const papers: PaperInput[] = [];

    for (const paper of rawPapers) {
      if (
        typeof paper?.id !== "string" ||
        typeof paper?.title !== "string" ||
        !paper.id.trim() ||
        !paper.title.trim()
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Every paper must include a valid ID and title.",
          },
          { status: 400 }
        );
      }

      const abstract =
        typeof paper.abstract === "string"
          ? paper.abstract.trim()
          : "";

      if (abstract.length > MAX_ABSTRACT_LENGTH) {
        return NextResponse.json(
          {
            success: false,
            error: `The abstract for "${paper.title}" exceeds the maximum allowed length.`,
          },
          { status: 413 }
        );
      }

      papers.push({
        id: paper.id,
        title: paper.title,
        authors: Array.isArray(paper.authors)
          ? paper.authors.filter(
              (author: unknown): author is string =>
                typeof author === "string"
            )
          : [],
        year:
          typeof paper.year === "number"
            ? paper.year
            : null,
        journal:
          typeof paper.journal === "string"
            ? paper.journal
            : "",
        doi:
          typeof paper.doi === "string"
            ? paper.doi
            : null,
        abstract,
        citationCount:
          typeof paper.citationCount === "number"
            ? paper.citationCount
            : 0,
        isOpenAccess: paper.isOpenAccess === true,
        publicationType:
          typeof paper.publicationType === "string"
            ? paper.publicationType
            : "",
      });
    }

    const baseUrl = (
      process.env.OLLAMA_BASE_URL ||
      "http://127.0.0.1:11434"
    ).replace(/\/$/, "");

    const model =
      process.env.OLLAMA_MODEL || "qwen3:4b";

    const results = [];

    // Process sequentially to avoid overloading local Ollama.
    for (const paper of papers) {
      let analysis;

      if (!paper.abstract?.trim()) {
        // Never invent research details when no abstract exists.
        analysis = createEmptyAnalysis();
      } else {
        analysis = await analyzePaper(
          paper,
          model,
          baseUrl
        );
      }

      results.push({
        id: paper.id,
        title: paper.title,
        year: paper.year ?? null,
        authors: paper.authors || [],
        sourcePages: [],
        totalPages: 0,
        truncated: false,
        analysis,
      });
    }

    return NextResponse.json({
      success: true,
      model,
      analysisBasis:
        "Saved abstracts and publication metadata",
      dimensions: criteria,
      papers: results,
      message:
        "Academic paper comparison completed successfully.",
    });

  } catch (error) {
    console.error("Paper comparison error:", error);

    const message =
      error instanceof Error ? error.message : "";

    const timeout =
      message.toLowerCase().includes("timeout") ||
      message.toLowerCase().includes("aborted");

    return NextResponse.json(
      {
        success: false,
        error: timeout
          ? "AI analysis timed out. Try comparing fewer papers."
          : message ||
            "Unable to complete paper comparison. Check that Ollama is running.",
      },
      { status: timeout ? 504 : 500 }
    );
  }
}
