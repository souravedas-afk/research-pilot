
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileSearch,
  GitCompareArrows,
  Library,
  Search,
  X,
  ExternalLink,
  Save,
} from "lucide-react";

type Paper = {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  abstract: string;
  doi: string | null;
  url: string;
  pdfUrl?: string | null;
  journal: string;
  citationCount?: number;
  isOpenAccess?: boolean;
  publicationType?: string;
};

const PAPER_KEY = "research-pilot-paper-data";
const SAVED_KEY = "research-pilot-saved-papers";
const NOTES_KEY = "research-pilot-comparison-notes-v1";
const MAX_PAPERS = 4;

const comparisonCriteria = [
  {
    id: "researchObjectives",
    title: "Research Objectives",
    description: "The primary aims and purpose of the research.",
  },
  {
    id: "methodology",
    title: "Methodology",
    description: "Research design, methods and analytical approaches.",
  },
  {
    id: "keyFindings",
    title: "Key Findings",
    description: "Major results and contributions of the research.",
  },
  {
    id: "limitations",
    title: "Limitations",
    description: "Constraints and weaknesses acknowledged by the authors.",
  },
  {
    id: "futureResearch",
    title: "Future Research",
    description: "Recommended directions for further investigation.",
  },
  {
    id: "researchGaps",
    title: "Research Gaps",
    description: "Unresolved questions and underexplored research areas.",
  },
];
type ExtractedPage = {
  page: number;
  text: string;
};

type AnalysisAnswer = {
  answer: string;
  evidencePages: number[];
};

type PaperAnalysis = {
  id: string;
  title: string;
  sourcePages: number[];
  totalPages: number;
  truncated: boolean;
  analysis: Record<string, AnalysisAnswer>;
};

type ComparisonResponse = {
  success: boolean;
  model: string;
  papers: PaperAnalysis[];
};

async function readApiResponse(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    throw new Error(
      `API returned an unexpected response (${response.status}).`
    );
  }

  const data = await response.json();

  if (!response.ok || data.success === false) {
    throw new Error(data.error || "Request failed.");
  }

  return data;
}
export default function ComparePage() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [generated, setGenerated] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});


const [comparisonResult, setComparisonResult] =
  useState<ComparisonResponse | null>(null);

const [comparing, setComparing] = useState(false);

const [comparisonError, setComparisonError] = useState("");

const [comparisonProgress, setComparisonProgress] =
  useState("");

  useEffect(() => {
    try {
      const ids: string[] = JSON.parse(
        localStorage.getItem(SAVED_KEY) || "[]"
      );

      const data: Record<string, Paper> = JSON.parse(
        localStorage.getItem(PAPER_KEY) || "{}"
      );

      const savedPapers = ids
        .map((id) => data[id])
        .filter(Boolean);

      setPapers(savedPapers);

      const savedNotes = JSON.parse(
        localStorage.getItem(NOTES_KEY) || "{}"
      );

      setNotes(savedNotes);
    } catch (error) {
      console.error("Unable to load comparison data:", error);
      setPapers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const filteredPapers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return papers;

    return papers.filter(
      (paper) =>
        paper.title.toLowerCase().includes(query) ||
        paper.authors?.some((author) =>
          author.toLowerCase().includes(query)
        )
    );
  }, [papers, search]);

  const selectedPapers = selected
    .map((id) => papers.find((paper) => paper.id === id))
    .filter((paper): paper is Paper => Boolean(paper));

  function togglePaper(id: string) {
  if (comparing) return;

  setGenerated(false);

    setSelected((previous) => {
      if (previous.includes(id)) {
        return previous.filter((item) => item !== id);
      }

      if (previous.length >= MAX_PAPERS) {
        return previous;
      }

      return [...previous, id];
    });
  }





  function clearSelection() {
  if (comparing) return;

  setSelected([]);
}

async function generateComparison() {
  if (selectedPapers.length < 2 || comparing) return;

  setComparing(true);
  setComparisonError("");
  setComparisonResult(null);
  setGenerated(false);

  try {
    setComparisonProgress(
      "Preparing saved research papers..."
    );

    const preparedPapers = selectedPapers.map((paper) => ({
      id: paper.id,
      title: paper.title,
      authors: paper.authors || [],
      year: paper.year,
      journal: paper.journal || "",
      doi: paper.doi || null,
      abstract: (paper.abstract || "").trim(),
      url: paper.url || "",
      citationCount: paper.citationCount ?? 0,
      isOpenAccess: paper.isOpenAccess ?? false,
      publicationType: paper.publicationType || "",
    }));

    setComparisonProgress(
      "Qwen3:4b is analyzing your saved research papers..."
    );

    const response = await fetch("/api/compare/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        papers: preparedPapers,
      }),
    });

    const result: ComparisonResponse =
      await readApiResponse(response);

    if (!Array.isArray(result.papers)) {
      throw new Error("Invalid AI comparison results.");
    }

    setComparisonResult(result);
    setGenerated(true);
    setComparisonProgress("Comparison completed.");

    setTimeout(() => {
      document
        .getElementById("comparison-matrix")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 100);

  } catch (error) {
    setComparisonError(
      error instanceof Error
        ? error.message
        : "Unable to compare the selected papers."
    );

    setComparisonProgress("");

  } finally {
    setComparing(false);
  }
}

  function updateNote(
    paperId: string,
    criterionId: string,
    value: string
  ) {
    const key = `${paperId}::${criterionId}`;
    const updated = { ...notes, [key]: value };

    setNotes(updated);

    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error("Unable to save comparison notes:", error);
    }
  }

  function getNote(paperId: string, criterionId: string) {
    return notes[`${paperId}::${criterionId}`] || "";
  }

  function getAuthors(paper: Paper) {
    return paper.authors?.length
      ? paper.authors.join(", ")
      : "Author information unavailable";
  }

  function getAbstract(paper: Paper) {
    return paper.abstract &&
      !paper.abstract.startsWith("No abstract")
      ? paper.abstract
      : "Abstract unavailable in the saved publication data.";
  }

  const completedCells = selectedPapers.reduce(
    (total, paper) =>
      total +
      comparisonCriteria.filter(
        (criterion) =>
          getNote(paper.id, criterion.id).trim().length > 0
      ).length,
    0
  );

  const totalCells =
    selectedPapers.length * comparisonCriteria.length;

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-slate-900">
      <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-6 lg:px-8">

        {/* HEADER */}

        <header className="mb-8">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-orange-600"
          >
            <ArrowLeft size={16} />
            Back to Overview
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <div className="mb-3 flex items-center gap-2 text-orange-600">
                <GitCompareArrows size={23} />
                <span className="text-xs font-bold tracking-[2px]">
                  RESEARCH PILOT
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Compare Research Papers
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Compare academic publications side by side across
                eight essential research dimensions.
              </p>
            </div>

            <Link
              href="/library"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold shadow-sm transition hover:border-orange-300 hover:text-orange-600"
            >
              <Library size={17} />
              My Library
            </Link>
          </div>
        </header>

        {/* OVERVIEW */}

        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <BookOpen className="mb-3 text-orange-500" size={22} />
            <p className="text-2xl font-bold">{papers.length}</p>
            <p className="mt-1 text-xs text-slate-500">
              Saved publications
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <GitCompareArrows className="mb-3 text-blue-500" size={22} />
            <p className="text-2xl font-bold">{selected.length}</p>
            <p className="mt-1 text-xs text-slate-500">
              Selected publications
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <CheckCircle2 className="mb-3 text-emerald-500" size={22} />
            <p className="text-2xl font-bold">
              {selected.length >= 2 ? "Ready" : "Waiting"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Comparison status
            </p>
          </div>
        </div>

        {/* SELECT PAPERS */}

        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">
                Select Research Papers
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Select between 2 and 4 papers from your saved library.
              </p>
            </div>

            <span className="rounded-full bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700">
              {selected.length} / {MAX_PAPERS} selected
            </span>
          </div>

          <div className="relative mb-5">
            <Search
              size={17}
              className="absolute left-3 top-3.5 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search papers by title or author..."
              className="w-full rounded-lg border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading your saved publications...
            </div>
          ) : filteredPapers.length === 0 ? (
            <div className="rounded-xl bg-slate-50 px-5 py-12 text-center">
              <FileSearch
                size={38}
                className="mx-auto mb-3 text-slate-300"
              />

              <h3 className="font-semibold text-slate-800">
                No saved papers found
              </h3>

              <p className="mt-2 text-xs text-slate-500">
                Save academic papers from Discover before comparing them.
              </p>

              <Link
                href="/discover"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
              >
                Discover Papers
                <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredPapers.map((paper) => {
                const isSelected = selected.includes(paper.id);
                const disabled =
                  !isSelected && selected.length >= MAX_PAPERS;

                return (
                  <button
                    key={paper.id}
                    type="button"
                    onClick={() => togglePaper(paper.id)}
                    disabled={disabled}
                    aria-pressed={isSelected}
                    className={`rounded-xl border p-4 text-left transition ${
                      isSelected
                        ? "border-orange-400 bg-orange-50 shadow-sm"
                        : "border-slate-200 bg-white hover:border-orange-200 hover:shadow-sm"
                    } disabled:cursor-not-allowed disabled:opacity-40`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 shrink-0">
                        {isSelected ? (
                          <CheckCircle2
                            size={21}
                            className="text-orange-500"
                          />
                        ) : (
                          <div className="h-5 w-5 rounded-full border-2 border-slate-300" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold leading-6 text-slate-800">
                          {paper.title}
                        </h3>

                        <p className="mt-2 text-xs leading-5 text-slate-500">
                          {getAuthors(paper)}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">
                            {paper.year || "Year unavailable"}
                          </span>

                          <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">
                            {paper.journal || "Source unavailable"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={clearSelection}
              disabled={selected.length === 0}
              className="rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            >
              Clear selection
            </button>

            <button
              type="button"
              onClick={generateComparison}
              disabled={selected.length < 2 || comparing}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Compare Selected Papers
              <ArrowRight size={17} />
            </button>
          </div>
        </section>


{comparisonProgress && (
  <div
    role="status"
    className="mb-4 rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800"
  >
    {comparisonProgress}
  </div>
)}

{comparisonError && (
  <div
    role="alert"
    className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
  >
    {comparisonError}
  </div>
)}





{/* COMPARISON MATRIX */}

{generated && selectedPapers.length >= 2 && (
  <section
    id="comparison-matrix"
    className="scroll-mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
  >
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="mb-2 flex items-center gap-2 text-orange-600">
          <GitCompareArrows size={20} />
          <span className="text-[10px] font-bold tracking-widest">
            SIDE-BY-SIDE ANALYSIS
          </span>
        </div>

        <h2 className="text-xl font-bold text-slate-900">
          Research Comparison Matrix
        </h2>

        <p className="mt-2 text-xs leading-5 text-slate-500">
          AI-generated comparison based on saved research abstracts
          and publication metadata.
        </p>
      </div>

      <button
        type="button"
        onClick={() => setGenerated(false)}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:text-red-500"
      >
        <X size={15} />
        Close
      </button>
    </div>

            {/* SIDE-BY-SIDE TABLE */}


{/* SIDE-BY-SIDE AI COMPARISON TABLE */}

{comparisonResult && (
  <div>
    <div
      style={{
        marginBottom: 18,
        padding: 15,
        borderRadius: 9,
        background: "#f8fafc",
        border: "1px solid #e2e6ed",
        color: "#475569",
        fontSize: 12,
        lineHeight: 1.7,
      }}
    >
      AI model: {comparisonResult.model}.
      Analysis is based on saved abstracts and publication
metadata, not full-text PDFs. Verify important
conclusions against the original publications.
    </div>

    <div
      style={{
        overflowX: "auto",
        border: "1px solid #e2e6ed",
        borderRadius: 10,
      }}
    >
      <table
        style={{
          width: "100%",
          minWidth:
            220 + selectedPapers.length * 320,
          borderCollapse: "collapse",
          tableLayout: "fixed",
          textAlign: "left",
          background: "#ffffff",
        }}
      >
        <thead>
          <tr>
            <th
              style={{
                width: 220,
                padding: 20,
                background: "#172033",
                color: "#ffffff",
                fontSize: 12,
                fontWeight: 750,
              }}
            >
              RESEARCH DIMENSIONS
            </th>

            {selectedPapers.map((paper, index) => (
              <th
                key={paper.id}
                style={{
                  padding: 20,
                  background: "#fff1e7",
                  borderLeft: "1px solid #e2e6ed",
                  verticalAlign: "top",
                }}
              >
                <div
                  style={{
                    color: "#ea580c",
                    fontSize: 11,
                    fontWeight: 800,
                    marginBottom: 10,
                  }}
                >
                  PAPER {index + 1}
                </div>

                <div
                  style={{
                    fontSize: 14,
                    color: "#172033",
                    fontWeight: 750,
                    lineHeight: 1.6,
                  }}
                >
                  {paper.title}
                </div>

                <div
                  style={{
                    marginTop: 8,
                    fontSize: 11,
                    fontWeight: 400,
                    color: "#64748b",
                  }}
                >
                  {paper.year || "Year unavailable"}
                </div>
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {comparisonCriteria.map((criterion, index) => (
            <tr key={criterion.id}>
              <th
                scope="row"
                style={{
                  padding: 20,
                  background: "#f8fafc",
                  borderTop: "1px solid #e2e6ed",
                  verticalAlign: "top",
                }}
              >
                <div
                  style={{
                    color: "#ea580c",
                    fontSize: 11,
                    fontWeight: 800,
                    marginBottom: 8,
                  }}
                >
                  0{index + 1}
                </div>

                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 750,
                    color: "#172033",
                    lineHeight: 1.5,
                    marginBottom: 8,
                  }}
                >
                  {criterion.title}
                </div>

                <div
                  style={{
                    color: "#64748b",
                    fontSize: 11,
                    fontWeight: 400,
                    lineHeight: 1.7,
                  }}
                >
                  {criterion.description}
                </div>
              </th>

              {selectedPapers.map((paper) => {
                const result =
                  comparisonResult.papers.find(
                    (item) => item.id === paper.id
                  );

                const analysis =
                  result?.analysis[criterion.id];

                const answer = analysis?.answer;

                const evidencePages =
                  analysis?.evidencePages?.filter(
                    (page) =>
                      result?.sourcePages.includes(page)
                  ) || [];

                return (
                  <td
                    key={paper.id}
                    style={{
                      padding: 20,
                      borderTop: "1px solid #e2e6ed",
                      borderLeft: "1px solid #e2e6ed",
                      verticalAlign: "top",
                      background:
                        index % 2 === 0
                          ? "#ffffff"
                          : "#fcfcfd",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 13,
                        lineHeight: 1.9,
                        color: "#334155",
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {answer === "Not specified in paper."
                        ? "Not established from the analyzed excerpts."
                        : answer ||
                          "Analysis unavailable."}
                    </div>

                    {evidencePages.length > 0 && (
                      <div
                        style={{
                          color: "#c2410c",
                          fontSize: 11,
                          fontWeight: 650,
                          marginTop: 14,
                          paddingTop: 10,
                          borderTop: "1px solid #f1f5f9",
                        }}
                      >
                        Suggested source pages:{" "}
                        {evidencePages.join(", ")}
                      </div>
                    )}

                    {result?.truncated && (
                      <p
                        style={{
                          fontSize: 11,
                          color: "#92400e",
                        }}
                      >
                        Some PDF content exceeded
                        the extraction limit.
                      </p>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <p
      style={{
        fontSize: 11,
        color: "#64748b",
        lineHeight: 1.7,
        marginTop: 16,
      }}
    >
      Research gaps identified through AI interpretation
      should be independently verified. Missing information
      does not necessarily mean that it is absent from the
      complete publication.
    </p>
  </div>
)}

          </section>
        )}

        {/* FOOTER */}

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-400">
          <span>RESEARCH PILOT · ACADEMIC PAPER COMPARISON</span>

          <Link
            href="/discover"
            className="font-semibold transition hover:text-orange-600"
          >
            Discover more papers →
          </Link>
        </footer>
      </div>
    </main>
  );
  }
