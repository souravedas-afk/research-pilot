
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Atom, Search, Bell, ChevronDown, LayoutDashboard,
  Compass, Library, Sparkles, Network, GitCompareArrows,
  FlaskConical, Users, Settings, Bookmark, BookOpen,
  ExternalLink, Trash2, FolderPlus, X, FileText,
  CalendarDays, ArrowUpRight, Layers, Folder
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

const STORAGE_KEY = "research-pilot-saved-papers";
const PAPER_KEY = "research-pilot-paper-data";
const COLLECTION_KEY = "research-pilot-collections";

export default function LibraryPage() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("all");
  const [collections, setCollections] = useState<string[]>([]);
  const [activeCollection, setActiveCollection] = useState("All papers");
  const [paperCollections, setPaperCollections] = useState<Record<string, string>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [newCollection, setNewCollection] = useState("");

  useEffect(() => {
    function loadLibrary() {
      try {
        const ids: string[] = JSON.parse(
          localStorage.getItem(STORAGE_KEY) || "[]"
        );

        const data: Record<string, Paper> = JSON.parse(
          localStorage.getItem(PAPER_KEY) || "{}"
        );

        const storedCollections: string[] = JSON.parse(
          localStorage.getItem(COLLECTION_KEY) || "[]"
        );

        const storedPaperCollections: Record<string, string> = JSON.parse(
          localStorage.getItem("research-pilot-paper-collections") || "{}"
        );

        setPapers(ids.map(id => data[id]).filter(Boolean));
        setCollections(storedCollections);
        setPaperCollections(storedPaperCollections);
      } catch {
        setPapers([]);
        setCollections([]);
      }
    }

    loadLibrary();

    window.addEventListener("storage", loadLibrary);

    return () => window.removeEventListener("storage", loadLibrary);
  }, []);

  const filteredPapers = useMemo(() => {
    return papers.filter(paper => {
      const query = search.toLowerCase();

      const matchesSearch =
        paper.title.toLowerCase().includes(query) ||
        paper.authors.join(" ").toLowerCase().includes(query);

      const matchesYear =
        year === "all" || String(paper.year) === year;

      const matchesCollection =
        activeCollection === "All papers" ||
        (activeCollection === "Unsorted"
          ? !paperCollections[paper.id]
          : paperCollections[paper.id] === activeCollection);

      return matchesSearch && matchesYear && matchesCollection;
    });
  }, [papers, search, year, activeCollection, paperCollections]);

  function removePaper(id: string) {
    const updated = papers.filter(paper => paper.id !== id);
    const ids = updated.map(paper => paper.id);

    const data: Record<string, Paper> = JSON.parse(
      localStorage.getItem(PAPER_KEY) || "{}"
    );

    delete data[id];

    setPapers(updated);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    localStorage.setItem(PAPER_KEY, JSON.stringify(data));
  }

  function createCollection(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const name = newCollection.trim();

    if (!name || collections.includes(name)) return;

    const updated = [...collections, name];

    setCollections(updated);
    localStorage.setItem(COLLECTION_KEY, JSON.stringify(updated));

    setNewCollection("");
    setModalOpen(false);
    setActiveCollection(name);
  }

  function assignCollection(paperId: string, collection: string) {
    const updated = { ...paperCollections };

    if (collection === "Unsorted") {
      delete updated[paperId];
    } else {
      updated[paperId] = collection;
    }

    setPaperCollections(updated);

    localStorage.setItem(
      "research-pilot-paper-collections",
      JSON.stringify(updated)
    );
  }

  const years = Array.from(
    new Set(papers.map(paper => paper.year).filter(Boolean))
  ).sort((a, b) => Number(b) - Number(a));

  return (
    <main>
      {/* HEADER */}
      <header className="topbar">
        <Link href="/" className="brand">
          <div className="brand-icon"><Atom size={23} /></div>
          <div>
            <div className="brand-name">Research Pilot</div>
            <div className="brand-subtitle">INTELLIGENT RESEARCH</div>
          </div>
        </Link>

        <div className="global-search">
          <Search size={16} className="search-icon" />
          <input placeholder="Search your research..." />
        </div>

        <div className="top-actions">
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
              className={`nav-link ${item.href === "/library" ? "active" : ""}`}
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

      <div className="page-container">

        {/* PAGE INTRO */}
        <div className="welcome-section">
          <div>
            <div className="eyebrow">
              <span className="eyebrow-dot" />
              YOUR PERSONAL RESEARCH COLLECTION
            </div>

            <h1 className="welcome-title">My Library</h1>

            <p className="welcome-description">
              Your saved research, organized in one intelligent workspace.
            </p>
          </div>

          <button
            className="primary-button"
            onClick={() => setModalOpen(true)}
          >
            <FolderPlus size={16} />
            New collection
          </button>
        </div>

        {/* STATISTICS */}
        <section className="library-stats">
          <div className="card library-stat">
            <div className="flex justify-between items-center">
              <span className="stat-label">SAVED PAPERS</span>
              <Bookmark size={18} color="#F97316" />
            </div>
            <div className="stat-value">{papers.length}</div>
            <div className="stat-detail">Total publications saved</div>
          </div>

          <div className="card library-stat">
            <div className="flex justify-between items-center">
              <span className="stat-label">COLLECTIONS</span>
              <Folder size={18} color="#6366F1" />
            </div>
            <div className="stat-value">{collections.length}</div>
            <div className="stat-detail">Your research categories</div>
          </div>

          <div className="card library-stat">
            <div className="flex justify-between items-center">
              <span className="stat-label">PUBLICATION YEARS</span>
              <CalendarDays size={18} color="#16A34A" />
            </div>
            <div className="stat-value">{years.length}</div>
            <div className="stat-detail">Different publication years</div>
          </div>
        </section>

        {/* COLLECTIONS */}
        <section className="mt-8">
          <div className="flex justify-between items-center gap-3">
            <div>
              <p className="section-label">ORGANIZE YOUR KNOWLEDGE</p>
              <h2 className="section-title">Collections</h2>
            </div>
          </div>

          <div className="library-collection-list">
            {["All papers", "Unsorted", ...collections].map(collection => (
              <button
                key={collection}
                onClick={() => setActiveCollection(collection)}
                className={`collection-chip ${
                  activeCollection === collection ? "active" : ""
                }`}
              >
                <Folder size={13} style={{ display: "inline", marginRight: 6 }} />
                {collection}
              </button>
            ))}
          </div>
        </section>

        {/* TOOLBAR */}
        <section className="library-toolbar">
          <div>
            <p className="section-label">YOUR PUBLICATIONS</p>
            <h2 className="section-title">
              {activeCollection}
              <span className="ml-2 text-xs font-normal text-slate-400">
                ({filteredPapers.length})
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="library-search">
              <Search size={15} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search title or author..."
              />
              {search && (
                <button onClick={() => setSearch("")} aria-label="Clear search">
                  <X size={14} />
                </button>
              )}
            </div>

            <select
              className="filter-select"
              style={{ width: 125 }}
              value={year}
              onChange={e => setYear(e.target.value)}
            >
              <option value="all">All years</option>
              {years.map(y => (
                <option key={y} value={String(y)}>{y}</option>
              ))}
            </select>
          </div>
        </section>

        {/* PAPERS */}
        <section className="mt-5">
          {filteredPapers.length === 0 ? (
            <div className="card library-empty">
              <div className="discover-empty-icon">
                <Library size={25} />
              </div>

              <h3 className="text-base font-bold text-slate-800">
                {papers.length === 0
                  ? "Your library is waiting for its first paper."
                  : "No matching papers found."}
              </h3>

              <p className="mt-2 text-xs leading-6 text-slate-400">
                {papers.length === 0
                  ? "Visit Discover Papers and save academic publications to see them here."
                  : "Try changing your search or collection filters."}
              </p>

              {papers.length === 0 && (
                <Link href="/discover" className="primary-button mx-auto mt-5">
                  <Search size={15} />
                  Discover papers
                </Link>
              )}
            </div>
          ) : (
            filteredPapers.map(paper => (
              <article key={paper.id} className="card library-paper">
                <div className="flex flex-wrap justify-between gap-3">
                  <div className="paper-badges">
                    <span className="paper-badge">
                      {paper.year || "Year unavailable"}
                    </span>
                    <span className="paper-badge neutral">
                      Saved publication
                    </span>
                  </div>

                  <button
                    className="library-action"
                    onClick={() => removePaper(paper.id)}
                  >
                    <Trash2 size={13} />
                    Remove
                  </button>
                </div>

                <a
                  href={paper.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="library-paper-title"
                >
                  {paper.title}
                  <ExternalLink
                    size={13}
                    style={{ display: "inline", marginLeft: 7 }}
                  />
                </a>

                <p className="paper-authors">
                  {paper.authors.join(", ") || "Author information unavailable"}
                </p>

                <p className="paper-abstract">
                  {paper.abstract.length > 350
                    ? paper.abstract.slice(0, 350) + "..."
                    : paper.abstract}
                </p>

                <div className="paper-footer">
                  <div className="text-[10px] text-slate-400">
                    <BookOpen size={13} style={{ display: "inline", marginRight: 5 }} />
                    {paper.journal}
                  </div>

                  <div className="paper-actions">
                    <select
                      className="filter-select"
                      style={{ width: 145 }}
                      value={paperCollections[paper.id] || "Unsorted"}
                      onChange={e => assignCollection(paper.id, e.target.value)}
                    >
                      <option value="Unsorted">Unsorted</option>
                      {collections.map(collection => (
                        <option key={collection} value={collection}>
                          {collection}
                        </option>
                      ))}
                    </select>

                    <a
                      href={paper.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="library-action"
                    >
                      Open paper
                      <ArrowUpRight size={13} />
                    </a>
                  </div>
                </div>
              </article>
            ))
          )}
        </section>

        <footer className="footer">
          <span>RESEARCH PILOT · PERSONAL RESEARCH LIBRARY</span>
          <span>ORGANIZE · SAVE · DISCOVER</span>
        </footer>
      </div>

      {/* CREATE COLLECTION MODAL */}
      {modalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <form className="modal" onSubmit={createCollection}>
            <div className="flex justify-between items-start">
              <div>
                <div className="stat-icon orange-bg">
                  <FolderPlus size={20} />
                </div>

                <h2 className="mt-4 text-xl font-bold">
                  Create collection
                </h2>

                <p className="mt-2 text-xs text-slate-500">
                  Group related academic publications together.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <label className="modal-label">Collection name</label>

            <input
              required
              autoFocus
              className="library-collection-input mt-2"
              value={newCollection}
              onChange={e => setNewCollection(e.target.value)}
              placeholder="e.g. Machine Learning Research"
            />

            {collections.includes(newCollection.trim()) && (
              <p className="mt-2 text-xs text-red-500">
                This collection already exists.
              </p>
            )}

            <div className="mt-7 flex justify-end gap-2">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={
                  !newCollection.trim() ||
                  collections.includes(newCollection.trim())
                }
              >
                <FolderPlus size={15} />
                Create collection
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
