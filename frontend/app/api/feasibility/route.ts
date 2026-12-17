
import { NextResponse } from "next/server";

const MAX_INPUT_LENGTH = 12000;

const dimensions = [
  { id: "scope", name: "Scope Clarity" },
  { id: "data", name: "Data Availability" },
  { id: "methodology", name: "Methodological Feasibility" },
  { id: "time", name: "Time Feasibility" },
  { id: "resources", name: "Resources & Budget" },
  { id: "ethics", name: "Ethics & Research Risks" },
];

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function parseAIResponse(raw: string) {
  const cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/```json|```/gi, "")
    .trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start < 0 || end <= start) {
    throw new Error("Invalid AI response.");
  }

  return JSON.parse(cleaned.slice(start, end + 1));
}


const dimensionWeights: Record<string, number> = {
  scope: 20,
  data: 20,
  methodology: 20,
  time: 15,
  resources: 10,
  ethics: 15,
};

function normalizeResult(data: any) {
  const normalizedDimensions = dimensions.map((item) => {
    const result = Array.isArray(data.dimensions)
      ? data.dimensions.find((d: any) => d.id === item.id)
      : null;

    const rawScore = Number(result?.score);

    return {
      ...item,
      score: Number.isFinite(rawScore)
        ? Math.max(0, Math.min(100, Math.round(rawScore)))
        : 50,
      assessment:
        clean(result?.assessment) ||
        "Insufficient information for a reliable assessment.",
      recommendations: Array.isArray(result?.recommendations)
        ? result.recommendations.filter(
            (x: unknown) => typeof x === "string"
          )
        : [],
    };
  });

  // Calculate the overall score using fixed dimension weights.
  const overallScore = Math.round(
    normalizedDimensions.reduce(
      (total, item) =>
        total + item.score * dimensionWeights[item.id] / 100,
      0
    )
  );

  const criticalIssues = Array.isArray(data.criticalIssues)
    ? data.criticalIssues.filter(
        (x: unknown) => typeof x === "string"
      )
    : [];

  const blockingIssues = Array.isArray(data.blockingIssues)
    ? data.blockingIssues.filter(
        (x: unknown) => typeof x === "string"
      )
    : [];

  const missingInformation = Array.isArray(data.missingInformation)
    ? data.missingInformation.filter(
        (x: unknown) => typeof x === "string"
      )
    : [];

  // Missing information alone must not make research infeasible.
  const verdict =
    blockingIssues.length > 0 && overallScore < 50
      ? "not_currently_feasible"
      : overallScore >= 75
        ? "feasible"
        : overallScore >= 50
          ? "feasible_with_modifications"
          : "not_currently_feasible";

  return {
    verdict,
    overallScore,
    assessmentStatus: missingInformation.length > 0
      ? "provisional"
      : "based_on_provided_information",

    executiveSummary: clean(data.executiveSummary),

    dimensions: normalizedDimensions,
    criticalIssues,
    blockingIssues,

    actionPlan: Array.isArray(data.actionPlan)
      ? data.actionPlan.filter(
          (x: unknown) => typeof x === "string"
        )
      : [],

    missingInformation,

    finalRecommendation: clean(data.finalRecommendation),
    limitations: clean(data.limitations),
  };
}


export async function POST(request: Request) {
  try {
    const body = await request.json();

    const input = {
      title: clean(body.title),
      field: clean(body.field),
      researchQuestion: clean(body.researchQuestion),
      objectives: clean(body.objectives),
      studyPopulation: clean(body.studyPopulation),
      location: clean(body.location),
      dataAccess: clean(body.dataAccess),
      methodology: clean(body.methodology),
      timeframe: clean(body.timeframe),
      budgetResources: clean(body.budgetResources),
      ethics: clean(body.ethics),
      additionalContext: clean(body.additionalContext),
    };

    if (!input.title || !input.researchQuestion || !input.objectives) {
      return NextResponse.json(
        { error: "Research title, question and objectives are required." },
        { status: 400 }
      );
    }

    const totalLength = Object.values(input)
      .reduce((sum, value) => sum + value.length, 0);

    if (totalLength > MAX_INPUT_LENGTH) {
      return NextResponse.json(
        { error: "Research information is too long." },
        { status: 413 }
      );
    }

    const baseUrl =
      process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";

    const model = process.env.OLLAMA_MODEL || "qwen3:4b";


const prompt = `
You are Research Pilot's professional academic research feasibility evaluator.

Your responsibility is to evaluate whether a proposed research project can realistically be conducted by a university student or academic researcher.

Evaluate the research idea, not an existing publication.

RESEARCH INFORMATION:
${JSON.stringify(input, null, 2)}

ASSESSMENT DIMENSIONS:
${JSON.stringify(dimensions)}

Evaluate all six dimensions:

1. Scope Clarity
2. Data Availability
3. Methodological Feasibility
4. Time Feasibility
5. Resources & Budget
6. Ethics & Research Risks

SCORING RULES:

Use scores from 0 to 100.

0-39: Weak feasibility
40-69: Moderate feasibility
70-100: Strong feasibility

IMPORTANT SCORING PRINCIPLES:

1. Missing information does NOT automatically mean the research is infeasible.

2. Evaluate the feasibility of the proposed research, not merely the completeness of the application form.

3. When information is unavailable, use a reasonable provisional score around 50-60 and explicitly explain the uncertainty.

4. Never assign a very low score simply because the researcher has not provided a budget, timeframe or detailed research procedure.

5. Evaluate positive information fairly. For example, confirmed access to student participants should improve the Data Availability assessment, even if recruitment procedures need further clarification.

6. Distinguish between:
   - Confirmed strengths
   - Identified weaknesses
   - Missing information
   - Genuine barriers that prevent the research from proceeding.

7. A missing budget is not proof that a project is unaffordable.

8. A missing timeline is not proof that a project cannot be completed.

9. Do not assume that a control group, experimental design or expensive software is necessary for every quantitative study.

10. Recommend methodology appropriate to the research question and available resources.

OVERALL SCORE:

Calculate the overall score using these dimension weights:

Scope Clarity: 20%
Data Availability: 20%
Methodological Feasibility: 20%
Time Feasibility: 15%
Resources & Budget: 10%
Ethics & Research Risks: 15%

The server will independently calculate the final weighted score.

VERDICT GUIDELINES:

75-100: feasible
50-74: feasible_with_modifications
0-49: not_currently_feasible

Only identify a genuine blocking issue when there is a substantial practical, methodological, legal or ethical barrier.

Missing information alone must never be classified as a blocking issue.

ASSESSMENT QUALITY:

- Provide specific, meaningful explanations.
- Identify the strengths of the research proposal.
- Explain weaknesses constructively.
- Give actionable recommendations.
- Suggest realistic research designs.
- Avoid unnecessary expenses.
- Do not invent institutional permissions, participant numbers, statistics, budgets or research findings.
- Do not guarantee research success.
- Distinguish assumptions from confirmed information.
- Recommend ethical approval where required by institutional policy.
- Keep recommendations appropriate for university students.

ACTION PLAN:

Provide 4-6 practical steps in logical order.

Each actionPlan item must be a plain sentence WITHOUT numbering because the interface handles numbering.

Return ONLY valid JSON in this structure:

{
  "verdict": "feasible | feasible_with_modifications | not_currently_feasible",
  "overallScore": 0,
  "executiveSummary": "Detailed but concise executive summary",
  "dimensions": [
    {
      "id": "scope",
      "score": 0,
      "assessment": "Evidence-based explanation",
      "recommendations": [
        "Practical recommendation"
      ]
    }
  ],
  "criticalIssues": [],
  "blockingIssues": [],
  "actionPlan": [],
  "missingInformation": [],
  "finalRecommendation": "Clear and practical research recommendation",
  "limitations": "Limitations of this preliminary assessment"
}

Include all six dimensions using their exact IDs.

Return valid JSON only. Do not include Markdown or additional commentary.
`;


    const response = await fetch(
      `${baseUrl.replace(/\/$/, "")}/api/chat`,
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
              content:
                "You are an evidence-conscious academic research feasibility expert. Return valid JSON only. Never invent evidence.",
            },
            {
              role: "user",
              content: "/no_think\n" + prompt,
            },
          ],
          format: "json",
          stream: false,
          think: false,
          options: {
            num_ctx: 4096,
            num_predict: 1800,
            temperature: 0.2,
          },
        }),
        signal: AbortSignal.timeout(180000),
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "The AI model could not process the feasibility assessment." },
        { status: 502 }
      );
    }

    const result = await response.json();
    const raw = result.message?.content || "";

    if (!raw.trim()) {
      throw new Error("Empty AI response.");
    }

    const assessment = normalizeResult(parseAIResponse(raw));

    return NextResponse.json({
      success: true,
      model,
      assessment,
    });

  } catch (error) {
    console.error("Feasibility assessment error:", error);

    const message = error instanceof Error ? error.message : "";

    const timeout =
      message.includes("timeout") || message.includes("aborted");

    return NextResponse.json(
      {
        error: timeout
          ? "AI assessment timed out. Please try again."
          : "Unable to generate feasibility assessment. Check Ollama and try again.",
      },
      { status: timeout ? 504 : 503 }
    );
  }
}
