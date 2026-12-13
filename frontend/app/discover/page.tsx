
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Atom, Search, Bell, ChevronDown, LayoutDashboard,
  Compass, Library, Sparkles, Network, GitCompareArrows,
  FlaskConical, Users, Settings, BookOpen, Bookmark,
  ExternalLink, Filter, RotateCcw, LoaderCircle,
  FileSearch, ArrowUpRight, CalendarDays, X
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
    pdfUrl?: string | null;
  topics: string[];
  citationCount: number;
  isOpenAccess: boolean;
  publicationType: string;
};

const navigation = [
  { label: "Overview", icon: LayoutDashboard, href: "/" },
  { label: "Discover", icon: Compass, href: "/discover" },
  { label: "My Library", icon: Library, href: "/library" },
  { label: "AI Research Studio", icon: Sparkles, href: "/assistant" },
  { label: "Citation Network", icon: Network, href: "/citations" },
  { label: "Compare Papers", icon: GitCompareArrows, href: "/compare" },
  { label: "Feasibility Lab", icon: FlaskConical, href: "/feasibility" },
  { label: "Team", icon: Users, href: "/workspace" },
];

const API = "https://api.openalex.org/works";

function reconstructAbstract(invertedIndex: Record<string, number[]> | null) {
  if (!invertedIndex) return "No abstract is available for this publication.";

  const words: string[] = [];

  Object.entries(invertedIndex).forEach(([word, positions]) => {
    positions.forEach(position => {
      words[position] = word;
    });
  });

  return words.filter(Boolean).join(" ");
}

function formatAuthors(authors: any[]) {
  return (authors || [])
    .slice(0, 5)
    .map(item => item.author?.display_name)
    .filter(Boolean);
}

export default function DiscoverPage() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [year, setYear] = useState("all");
  const [sort, setSort] = useState("relevance");
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [selectedPaper, setSelectedPaper] = useState<Paper | null>(null);

  const searchPapers = useCallback(async (searchTerm: string, pageNumber = 1) => {
    if (!searchTerm.trim()) {
      setError("Enter a research topic, paper title or author.");
      return;
    }

    setLoading(true);
    setError("");
    setHasSearched(true);
    setSubmittedQuery(searchTerm);
    setPage(pageNumber);

    try {
      const params = new URLSearchParams({
        search: searchTerm,
        "per-page": "15",
        page: String(pageNumber),
        select: "id,doi,title,publication_year,authorships,abstract_inverted_index,primary_location,best_oa_location,locations,biblio,cited_by_count,open_access,type",
      });

      if (year !== "all") {
        params.set("filter", `publication_year:${year}`);
      }

      if (sort === "newest") {
        params.set("sort", "publication_date:desc");
      } else if (sort === "oldest") {
        params.set("sort", "publication_date:asc");
      } else {
        params.set("sort", "relevance_score:desc");
      }

      const response = await fetch(`${API}?${params.toString()}`);

      if (!response.ok) {
        throw new Error(`Academic search failed (${response.status}).`);
      }

      const data = await response.json();

      const formatted: Paper[] = (data.results || []).map((item: any) => {
        const journal =
          item.primary_location?.source?.display_name ||
          item.locations?.[0]?.source?.display_name ||
          "Publication source unavailable";

        return {
  id: item.id,
  title: item.title || "Untitled publication",
  authors: formatAuthors(item.authorships),
  year: item.publication_year || null,
  abstract: reconstructAbstract(item.abstract_inverted_index),
  doi: item.doi || null,
url: item.doi || item.id,

pdfUrl:
  item.best_oa_location?.pdf_url ||
  item.primary_location?.pdf_url ||
  item.locations?.find((location: any) => location?.pdf_url)?.pdf_url ||
  null,

journal,
  topics: [],
  citationCount: item.cited_by_count ?? 0,
  isOpenAccess: item.open_access?.is_oa ?? false,
  publicationType: item.type || "Publication type unavailable",
};
      });

      setPapers(formatted);
      setTotalResults(data.meta?.count ?? formatted.length);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve academic papers."
      );
      setPapers([]);
    } finally {
      setLoading(false);
    }
  }, [year, sort]);

  useEffect(() => {
    const stored = localStorage.getItem("research-pilot-saved-papers");

    if (stored) {
      try {
        setSaved(JSON.parse(stored));
      } catch {
        setSaved([]);
      }
    }
  }, []);

  const savePaper = (paper: Paper) => {
    const exists = saved.includes(paper.id);
    const updated = exists
      ? saved.filter(id => id !== paper.id)
      : [...saved, paper.id];

    setSaved(updated);
    localStorage.setItem("research-pilot-saved-papers", JSON.stringify(updated));

    const existingPapers = JSON.parse(
      localStorage.getItem("research-pilot-paper-data") || "{}"
    );

    if (!exists) {
      existingPapers[paper.id] = paper;
    } else {
      delete existingPapers[paper.id];
    }

    localStorage.setItem(
      "research-pilot-paper-data",
      JSON.stringify(existingPapers)
    );
  };

  const visiblePapers = useMemo(() => papers, [papers]);

  return (
    <main>
      {/* HEADER */}
      <header className="topbar">
        <Link href="/" className="brand">
          <div className="brand-icon">
            <Atom size={23} />
          </div>
          <div>
            <div className="brand-name">Research Pilot</div>
            <div className="brand-subtitle">INTELLIGENT RESEARCH</div>
          </div>
        </Link>

        <div className="global-search">
          <Search size={16} className="search-icon" />
          <input
            placeholder="Search research projects..."
            aria-label="Search projects"
          />
        </div>

        <div className="top-actions">
          <Link href="/library" className="icon-button" aria-label="My library">
            <Bookmark size={17} />
          </Link>
          <button className="icon-button" aria-label="Notifications">
            <Bell size={18} />
          </button>
          <button className="profile-button">
            <div className="avatar">SD</div>
            <span className="hidden sm:inline text-xs font-semibold">Sourave</span>
            <ChevronDown size={14} />
          </button>
        </div>
      </header>

      {/* NAVIGATION */}
      <nav className="navbar">
        {navigation.map(item => {
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${item.href === "/discover" ? "active" : ""}`}
            >
              <Icon size={15} />
              {item.label}
            </Link>
          );
        })}

        <Link href="/settings" className="nav-link nav-settings">
          <Settings size={15} />
          Settings
        </Link>
      </nav>

      {/* PAGE */}
      <div className="page-container">

        <div className="eyebrow">
          <span className="eyebrow-dot" />
          ACADEMIC LITERATURE EXPLORER
        </div>

        {/* HERO */}
        <section className="discover-hero" style={{ marginTop: 15 }}>
          <div className="eyebrow" style={{ color: "#FDBA74" }}>
            <FileSearch size={16} />
            DISCOVER SCHOLARLY KNOWLEDGE
          </div>

          <h1>Find the research that moves ideas forward.</h1>

          <p>
            Explore academic publications, discover authors and uncover
            relevant research across disciplines.
          </p>

          <form
            className="discover-search"
            onSubmit={e => {
              e.preventDefault();
              searchPapers(query, 1);
            }}
          >
            <Search size={19} color="#94A3B8" />

            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search topics, titles, authors or keywords..."
              aria-label="Academic paper search"
            />

            <button type="submit" disabled={loading}>
              {loading ? "Searching..." : "Search papers"}
            </button>
          </form>

          <div className="mt-3 text-[10px] text-slate-400">
            Powered by OpenAlex · Global scholarly research discovery
          </div>
        </section>

        {/* FILTERS AND RESULTS */}
        <section className="discover-layout">

          {/* FILTER SIDEBAR */}
          <aside className="card discover-filter">
            <div className="flex items-center gap-2">
              <Filter size={16} color="#F97316" />
              <h2 className="filter-heading" style={{ margin: 0 }}>
                Refine results
              </h2>
            </div>

            <div className="discover-filter-grid">
              <div>
                <label className="filter-label">
                  PUBLICATION YEAR
                </label>

                <select
                  className="filter-select"
                  value={year}
                  onChange={e => setYear(e.target.value)}
                >
                  <option value="all">All years</option>
                  {Array.from({ length: 15 }, (_, i) => 2026 - i).map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="filter-label">
                  SORT BY
                </label>

                <select
                  className="filter-select"
                  value={sort}
                  onChange={e => setSort(e.target.value)}
                >
                  <option value="relevance">Relevance</option>
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </select>
              </div>
            </div>

            <button
              className="filter-reset"
              onClick={() => {
                setYear("all");
                setSort("relevance");
                if (submittedQuery) {
                  setTimeout(() => searchPapers(submittedQuery, 1), 0);
                }
              }}
            >
              <RotateCcw size={12} style={{ display: "inline", marginRight: 6 }} />
              Reset filters
            </button>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-[10px] font-bold text-slate-500">
                YOUR LIBRARY
              </p>
              <Link
                href="/library"
                className="mt-3 flex items-center justify-between text-xs text-slate-600 hover:text-orange-600"
              >
                Saved papers
                <span className="rounded-full bg-orange-50 px-2 py-1 text-orange-600">
                  {saved.length}
                </span>
              </Link>
            </div>
          </aside>

          {/* RESULTS */}
          <div className="discover-results">
            <div className="discover-results-header">
              <div>
                <p className="section-label">RESEARCH EXPLORER</p>
                <h2 className="section-title">
                  {hasSearched ? "Search results" : "Start exploring"}
                </h2>
                <p className="section-description">
                  {hasSearched
                    ? `Showing publications for "${submittedQuery}"`
                    : "Search millions of scholarly works from around the world."}
                </p>
              </div>

              {hasSearched && (
                <div className="paper-badge neutral">
                  {visiblePapers.length} results on this page
                </div>
              )}
            </div>

            {loading && (
              <div className="card discover-empty">
                <LoaderCircle
                  size={29}
                  className="mx-auto animate-spin text-orange-500"
                />
                <h3 className="mt-4 text-sm font-bold">
                  Searching academic literature
                </h3>
                <p className="discover-status mt-2">
                  Retrieving publications from OpenAlex...
                </p>
              </div>
            )}

            {!loading && error && (
              <div className="card discover-empty">
                <div className="discover-empty-icon">
                  <Search size={23} />
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  Search could not be completed
                </h3>
                <p className="discover-status mt-2">{error}</p>
                <button
                  className="primary-button mx-auto mt-4"
                  onClick={() => searchPapers(submittedQuery || query, page)}
                >
                  Try again
                </button>
              </div>
            )}

            {!loading && !error && !hasSearched && (
              <div className="card discover-empty">
                <div className="discover-empty-icon">
                  <FileSearch size={25} />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  Your next research discovery starts here.
                </h3>
                <p className="discover-status mt-2">
                  Enter a topic, paper title or author in the search box above.
                </p>

                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {[
                    "Artificial Intelligence",
                    "Climate Change",
                    "Machine Learning",
                    "Renewable Energy",
                  ].map(topic => (
                    <button
                      key={topic}
                      className="paper-action"
                      onClick={() => {
                        setQuery(topic);
                        searchPapers(topic, 1);
                      }}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!loading && !error && visiblePapers.map(paper => (
              <article key={paper.id} className="card paper-card">
                <div className="paper-badges">
  <span className="paper-badge">
    {paper.year || "Year unavailable"}
  </span>

  <span className="paper-badge neutral">
    {paper.publicationType}
  </span>

  <span className="paper-badge neutral">
    {paper.isOpenAccess ? "Open Access" : "Access not confirmed"}
  </span>

  <span className="paper-badge neutral">
    {paper.citationCount.toLocaleString()} citations
  </span>
</div>

                <a
                  href={paper.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="paper-title"
                >
                  {paper.title}
                  <ExternalLink
                    size={13}
                    style={{ display: "inline", marginLeft: 7 }}
                  />
                </a>

                <p className="paper-authors">
                  {paper.authors.length
                    ? paper.authors.join(", ")
                    : "Author information unavailable"}
                  {paper.authors.length === 5 ? " and others" : ""}
                </p>

                <p className="paper-abstract">
                  {paper.abstract.length > 450
                    ? `${paper.abstract.slice(0, 450)}...`
                    : paper.abstract}
                </p>

                <div className="paper-footer">
                  <div className="flex flex-wrap gap-3 text-[10px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <BookOpen size={12} />
                      {paper.journal}
                    </span>

                    {paper.doi && (
                      <span className="flex items-center gap-1">
                        DOI available
                      </span>
                    )}
                  </div>

                  <div className="paper-actions">
                    <button
  className="paper-action"
  onClick={() => setSelectedPaper(paper)}
>
  <BookOpen size={13} />
  View details
</button>
                    <button
                      className={`paper-action ${
                        saved.includes(paper.id) ? "saved" : ""
                      }`}
                      onClick={() => savePaper(paper)}
                    >
                      <Bookmark
                        size={13}
                        fill={saved.includes(paper.id) ? "currentColor" : "none"}
                      />
                      {saved.includes(paper.id) ? "Saved" : "Save paper"}
                    </button>

                    <a
                      href={paper.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="paper-action"
                    >
                      Read paper
                      <ArrowUpRight size={13} />
                    </a>
                  </div>
                </div>
              </article>
            ))}

{selectedPaper && (
  <div
    className="paper-modal-backdrop"
    onMouseDown={(e) => {
      if (e.target === e.currentTarget) {
        setSelectedPaper(null);
      }
    }}
  >
    <div
      className="paper-details-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paper-details-title"
    >
      <div className="paper-details-header">
        <div>
          <span className="section-label">
            ACADEMIC PUBLICATION
          </span>

          <h2 id="paper-details-title">
            Paper Details
          </h2>
        </div>

        <button
          type="button"
          className="icon-button"
          onClick={() => setSelectedPaper(null)}
          aria-label="Close paper details"
        >
          <X size={18} />
        </button>
      </div>

      <div className="paper-details-body">
        <div className="paper-badges">
          <span className="paper-badge">
            {selectedPaper.year || "Year unavailable"}
          </span>

          <span className="paper-badge neutral">
            Academic publication
          </span>
        </div>

        <h3 className="paper-details-title">
          {selectedPaper.title}
        </h3>

        <div className="paper-details-section">
          <h4>Authors</h4>
          <p>
            {selectedPaper.authors.length
              ? selectedPaper.authors.join(", ")
              : "Author information unavailable"}
          </p>
        </div>

        <div className="paper-details-section">
          <h4>Publication source</h4>
          <p>{selectedPaper.journal}</p>
        </div>
        <div className="paper-details-section">
  <h4>Research impact information</h4>

  <p>
    Citation count:{" "}
    {selectedPaper.citationCount.toLocaleString()}
  </p>

  <p>
    Open Access:{" "}
    {selectedPaper.isOpenAccess
      ? "Yes, identified by OpenAlex"
      : "Not identified as Open Access by OpenAlex"}
  </p>

  <p>
    Publication type: {selectedPaper.publicationType}
  </p>
</div>

        <div className="paper-details-section">
          <h4>Abstract</h4>
          <p className="paper-full-abstract">
            {selectedPaper.abstract}
          </p>
        </div>

        <div className="paper-details-section">
          <h4>DOI</h4>
          <p>
            {selectedPaper.doi || "DOI unavailable"}
          </p>
        </div>
      </div>

      <div className="paper-details-footer">
        <button
          type="button"
          className="secondary-button"
          onClick={() => setSelectedPaper(null)}
        >
          Close
        </button>

        <button
          type="button"
          className="secondary-button"
          disabled={!selectedPaper.doi}
          onClick={() => {
            if (selectedPaper.doi) {
              void navigator.clipboard.writeText(
                selectedPaper.doi
              );
            }
          }}
        >
          Copy DOI
        </button>

        <a
          href={selectedPaper.url}
          target="_blank"
          rel="noopener noreferrer"
          className="primary-button"
        >
          Open publication
          <ExternalLink size={14} />
        </a>
      </div>
    </div>
  </div>
)}

            {!loading && !error && hasSearched && visiblePapers.length > 0 && (
              <div className="discover-pagination">
                <button
                  className="secondary-button"
                  disabled={page <= 1}
                  onClick={() => searchPapers(submittedQuery, page - 1)}
                >
                  Previous
                </button>

                <span className="flex items-center px-3 text-xs text-slate-500">
                  Page {page} of {Math.max(1, Math.ceil(totalResults / 15))}
                </span>

                <button
  className="secondary-button"
  disabled={page >= Math.ceil(totalResults / 15)}
  onClick={() => searchPapers(submittedQuery, page + 1)}
>
  Next
</button>
              </div>
            )}

            {!loading && !error && hasSearched && visiblePapers.length === 0 && (
              <div className="card discover-empty">
                <div className="discover-empty-icon">
                  <Search size={22} />
                </div>
                <h3 className="text-sm font-bold">No publications found</h3>
                <p className="discover-status mt-2">
                  Try a different keyword or change your filters.
                </p>
              </div>
            )}
          </div>
        </section>

        <footer className="footer">
          <span>RESEARCH PILOT · ACADEMIC DISCOVERY</span>
          <span>DISCOVER · ANALYZE · CONNECT</span>
        </footer>
      </div>
    </main>
  );
}
