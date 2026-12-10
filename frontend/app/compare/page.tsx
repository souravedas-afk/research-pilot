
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
} from "lucide-react";

type Paper = {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  abstract: string;
  doi: string | null;
  url: string;
  journal: string;
  citationCount?: number;
  isOpenAccess?: boolean;
  publicationType?: string;
};

const PAPER_KEY = "research-pilot-paper-data";
const SAVED_KEY = "research-pilot-saved-papers";
const MAX_PAPERS = 4;

export default function ComparePage() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [generated, setGenerated] = useState(false);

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
    } catch (error) {
      console.error("Unable to load saved papers:", error);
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

  const selectedPapers = papers.filter((paper) =>
    selected.includes(paper.id)
  );

  function togglePaper(id: string) {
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

  function generateComparison() {
    if (selected.length < 2) return;
    setGenerated(true);
  }

  function clearSelection() {
    setSelected([]);
    setGenerated(false);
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
      : "Abstract unavailable";
  }

  const comparisonRows = [
    {
      label: "Publication title",
      getValue: (p: Paper) => p.title,
    },
    {
      label: "Authors",
      getValue: getAuthors,
    },
    {
      label: "Publication year",
      getValue: (p: Paper) => p.year ?? "Unavailable",
    },
    {
      label: "Journal / Source",
      getValue: (p: Paper) => p.journal || "Unavailable",
    },
    {
      label: "DOI",
      getValue: (p: Paper) => p.doi || "Unavailable",
    },
    {
      label: "Publication type",
      getValue: (p: Paper) =>
        p.publicationType || "Not provided",
    },
    {
      label: "Citation count",
      getValue: (p: Paper) =>
        p.citationCount ?? "Not provided",
    },
    {
      label: "Open Access",
      getValue: (p: Paper) =>
        p.isOpenAccess === undefined
          ? "Not provided"
          : p.isOpenAccess
            ? "Yes"
            : "No",
    },
    {
      label: "Research abstract",
      getValue: getAbstract,
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl px-5 py-8 md:px-8">

        {/* HEADER */}

        <div className="mb-8">
          <Link
            href="/"
            className="mb-5 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-orange-600"
          >
            <ArrowLeft size={16} />
            Back to Overview
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2 text-orange-600">
                <GitCompareArrows size={21} />
                <span className="text-xs font-bold tracking-widest">
                  RESEARCH PILOT
                </span>
              </div>

              <h1 className="text-2xl font-bold md:text-3xl">
                Automated Research Paper Comparison Matrix
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Compare academic publications side by side using
                their available bibliographic information and abstracts.
              </p>
            </div>

            <Link
              href="/library"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold hover:border-orange-300"
            >
              <Library size={17} />
              My Library
            </Link>
          </div>
        </div>

        {/* STATISTICS */}

        <div className="mb-7 grid grid-cols-2 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <BookOpen className="mb-3 text-orange-500" size={21} />
            <p className="text-2xl font-bold">{papers.length}</p>
            <p className="text-xs text-slate-500">Saved publications</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <GitCompareArrows className="mb-3 text-blue-500" size={21} />
            <p className="text-2xl font-bold">{selected.length}</p>
            <p className="text-xs text-slate-500">Selected for comparison</p>
          </div>

          <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 md:col-span-1">
            <CheckCircle2 className="mb-3 text-emerald-500" size={21} />
            <p className="text-2xl font-bold">
              {selected.length >= 2 ? "Ready" : "Waiting"}
            </p>
            <p className="text-xs text-slate-500">Comparison status</p>
          </div>
        </div>

        {/* PAPER SELECTION */}

        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-5 md:p-6">

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">
                Select Research Papers
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Choose at least 2 and up to 4 publications.
              </p>
            </div>

            <span className="rounded-full bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700">
              {selected.length} / {MAX_PAPERS} selected
            </span>
          </div>

          <div className="relative mb-5">
            <Search
              size={17}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search saved papers by title or author..."
              className="w-full rounded-lg border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-orange-400"
            />
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading your saved publications...
            </div>
          ) : filteredPapers.length === 0 ? (
            <div className="rounded-lg bg-slate-50 px-5 py-12 text-center">
              <FileSearch
                size={35}
                className="mx-auto mb-3 text-slate-300"
              />

              <h3 className="font-semibold">
                No saved papers found
              </h3>

              <p className="mt-2 text-xs text-slate-500">
                Save academic papers from Discover before comparing them.
              </p>

              <Link
                href="/discover"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-3 text-sm font-semibold text-white hover:bg-orange-600"
              >
                Discover Papers
                <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPapers.map((paper) => {
                const isSelected = selected.includes(paper.id);

                return (
                  <button
                    key={paper.id}
                    type="button"
                    onClick={() => togglePaper(paper.id)}
                    disabled={
                      !isSelected && selected.length >= MAX_PAPERS
                    }
                    className={`w-full rounded-lg border p-4 text-left transition ${
                      isSelected
                        ? "border-orange-400 bg-orange-50"
                        : "border-slate-200 hover:border-orange-200"
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-1">
                        {isSelected ? (
                          <CheckCircle2
                            size={19}
                            className="text-orange-500"
                          />
                        ) : (
                          <div className="h-5 w-5 rounded-full border-2 border-slate-300" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold">
                          {paper.title}
                        </h3>

                        <p className="mt-2 text-xs text-slate-500">
                          {paper.authors?.join(", ") ||
                            "Author information unavailable"}
                        </p>

                        <p className="mt-2 text-xs text-slate-400">
                          {paper.year || "Year unavailable"} ·{" "}
                          {paper.journal || "Source unavailable"}
                        </p>
                      </div>

                      {isSelected && (
                        <span className="text-xs font-semibold text-orange-600">
                          Selected
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={clearSelection}
              disabled={selected.length === 0}
              className="rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 disabled:opacity-40"
            >
              Clear selection
            </button>

            <button
              type="button"
              onClick={generateComparison}
              disabled={selected.length < 2}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Generate Comparison
              <ArrowRight size={16} />
            </button>
          </div>
        </section>

        {/* COMPARISON MATRIX */}

        {generated && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 md:p-6">

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">
                  Research Comparison Matrix
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Side-by-side comparison of selected publications.
                </p>
              </div>

              <button
                onClick={() => setGenerated(false)}
                className="flex items-center gap-2 text-xs text-slate-500 hover:text-red-500"
              >
                <X size={15} />
                Close matrix
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] border-collapse text-left">
                <thead>
                  <tr>
                    <th className="w-44 border border-slate-200 bg-slate-50 p-4 text-xs font-bold">
                      Comparison criteria
                    </th>

                    {selectedPapers.map((paper, index) => (
                      <th
                        key={paper.id}
                        className="border border-slate-200 bg-orange-50 p-4 text-xs font-bold"
                      >
                        Paper {index + 1}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {comparisonRows.map((row) => (
                    <tr key={row.label}>
                      <th className="border border-slate-200 bg-slate-50 p-4 align-top text-xs font-semibold">
                        {row.label}
                      </th>

                      {selectedPapers.map((paper) => (
                        <td
                          key={paper.id}
                          className="max-w-sm border border-slate-200 p-4 align-top text-xs leading-6 text-slate-600"
                        >
                          {row.getValue(paper)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50 p-4">
              <h3 className="text-sm font-bold text-blue-900">
                Comparison information
              </h3>

              <p className="mt-2 text-xs leading-6 text-blue-800">
                This initial comparison uses stored publication metadata
                and abstracts. Research objectives, methodologies,
                findings, strengths, limitations and research gaps
                require further full-text or AI-assisted analysis.
                Missing information is not assumed or invented.
              </p>
            </div>
          </section>
        )}

        <div className="mt-8 flex justify-between border-t border-slate-200 pt-5 text-xs text-slate-400">
          <span>RESEARCH PILOT · ACADEMIC ANALYSIS</span>
          <Link href="/discover" className="hover:text-orange-600">
            Discover more papers →
          </Link>
        </div>

      </div>
    </main>
  );
}
