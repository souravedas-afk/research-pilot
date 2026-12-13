"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Atom, Search, Bell, ChevronDown, LayoutDashboard, Compass, Library,
  Sparkles, Network, GitCompareArrows, FlaskConical, Users, Settings,
  ArrowUpRight, BookOpen, ExternalLink, ZoomIn, ZoomOut, RotateCcw,
  Download, Filter, X, LoaderCircle, GitBranch, CalendarDays,
} from "lucide-react";

type CitationNode = {
  id: string;
  openAlexId: string;
  kind: "seed" | "citing" | "reference" | "both";
  title: string;
  authors: string[];
  year: number | null;
  publicationDate: string | null;
  doi: string | null;
  citationCount: number;
  journal: string;
  abstract: string;
  isOpenAccess: boolean;
  publicationType: string;
  url: string;
};

type CitationEdge = {
  id: string;
  source: string;
  target: string;
  kind: "cites" | "cited-by";
};

type NetworkData = {
  success: boolean;
  query: string;
  seedId: string;
  nodes: CitationNode[];
  edges: CitationEdge[];
  meta: {
    totalCiting: number;
    shownCiting: number;
    totalReferenceLines: number;
    matchedReferences: number;
    shownReferences: number;
    limit: number;
    direction: string;
    fetchedAt: string;
  };
  source: string;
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

const COLORS = {
  seed: "#f97316",
  citing: "#2563eb",
  reference: "#0d9488",
  both: "#8b5cf6",
};

function shortTitle(title: string, max = 27) {
  return title.length > max ? title.slice(0, max - 1) + "…" : title;
}

function escapeCsv(value: string | number | null) {
  const text = String(value ?? "");
  return '"' + text.replace(/"/g, '""') + '"';
}

export default function CitationsPage() {
  const [query, setQuery] = useState("");
  const [direction, setDirection] = useState<"both" | "citing" | "references">("both");
  const [limit, setLimit] = useState("24");
  const [data, setData] = useState<NetworkData | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(1);
  const [showLabels, setShowLabels] = useState(true);
  const [kindFilter, setKindFilter] = useState<"all" | "citing" | "reference">("all");

  const selectedNode = data?.nodes.find((node) => node.id === selectedId) || null;
  const seed = data?.nodes.find((node) => node.kind === "seed") || null;

  async function buildNetwork(event?: React.FormEvent) {
    event?.preventDefault();
    if (!query.trim()) {
      setError("Enter a paper title, DOI or OpenAlex work ID.");
      return;
    }

    setLoading(true);
    setError("");
    setSelectedId(null);
    try {
      const params = new URLSearchParams({
        query: query.trim(),
        direction,
        limit,
      });
      const response = await fetch("/api/citations?" + params.toString(), {
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not build the citation network.");
      setData(result as NetworkData);
      setSelectedId(result.seedId);
      setZoom(1);
      setKindFilter("all");
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "Unable to retrieve citation data.");
    } finally {
      setLoading(false);
    }
  }

  const visibleNodes = useMemo(() => {
    if (!data) return [];
    return data.nodes.filter((node) => {
      if (node.kind === "seed" || node.kind === "both") return true;
      return kindFilter === "all" || node.kind === kindFilter;
    });
  }, [data, kindFilter]);

  const positions = useMemo(() => {
    if (!data || !seed) return new Map<string, { x: number; y: number }>();
    const map = new Map<string, { x: number; y: number }>();
    const center = { x: 500, y: 310 };
    map.set(seed.id, center);
    const left = visibleNodes.filter((node) => node.kind === "citing");
    const right = visibleNodes.filter((node) => node.kind === "reference");
    const both = visibleNodes.filter((node) => node.kind === "both");
    const place = (items: CitationNode[], x: number, radius: number, offset: number) => {
      items.forEach((node, index) => {
        const angle = (index / Math.max(items.length, 1)) * Math.PI * 2 - Math.PI / 2 + offset;
        map.set(node.id, {
          x: x + Math.cos(angle) * radius * 0.25,
          y: center.y + Math.sin(angle) * radius,
        });
      });
    };
    place(left, 245, 205, 0);
    place(right, 755, 205, Math.PI);
    place(both, 500, 235, Math.PI / 4);
    return map;
  }, [data, seed, visibleNodes]);

  function exportCsv() {
    if (!data) return;
    const header = ["Type", "Title", "Authors", "Year", "DOI", "Citations", "OpenAlex ID", "URL"];
    const rows = data.nodes.map((node) => [
      node.kind, node.title, node.authors.join("; "), node.year, node.doi,
      node.citationCount, node.openAlexId, node.url,
    ]);
    const csv = [header, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "research-pilot-citation-network.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main>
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
          <input placeholder="Search your research..." aria-label="Search research" />
        </div>
        <div className="top-actions">
          <Link href="/library" className="icon-button" aria-label="My library"><BookOpen size={17} /></Link>
          <button className="icon-button" aria-label="Notifications"><Bell size={18} /></button>
          <Link href="/settings" className="profile-button">
            <div className="avatar">SD</div>
            <span className="hidden sm:inline text-xs font-semibold">Sourave</span>
            <ChevronDown size={14} />
          </Link>
        </div>
      </header>

      <nav className="navbar">
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className={"nav-link " + (item.href === "/citations" ? "active" : "")}>
              <Icon size={15} />{item.label}
            </Link>
          );
        })}
        <Link href="/settings" className="nav-link nav-settings"><Settings size={15} />Settings</Link>
      </nav>

      <div className="page-container">
        <div className="eyebrow"><span className="eyebrow-dot" />SCHOLARLY KNOWLEDGE GRAPH</div>
        <section className="citation-hero">
          <div>
            <div className="citation-kicker"><GitBranch size={15} /> RESEARCH CONNECTIONS</div>
            <h1>See how research connects.</h1>
            <p>Trace the papers that shaped a study and discover the work that builds on it.</p>
          </div>
          <div className="citation-hero-mark"><Network size={76} strokeWidth={1.1} /></div>
        </section>

        <section className="card citation-search-card">
          <form onSubmit={buildNetwork}>
            <label className="citation-label" htmlFor="citation-query">FIND A PAPER TO EXPLORE</label>
            <div className="citation-search-row">
              <Search size={18} />
              <input
                id="citation-query"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Enter paper title, DOI or OpenAlex ID (e.g. W2741809807)"
              />
              <button type="submit" className="primary-button" disabled={loading}>
                {loading ? <><LoaderCircle size={15} className="animate-spin" /> Building...</> : <><Network size={15} /> Build network</>}
              </button>
            </div>
            <div className="citation-controls">
              <div>
                <span className="citation-control-label">RELATIONSHIPS</span>
                <div className="citation-segments">
                  {(["both", "citing", "references"] as const).map((item) => (
                    <button type="button" key={item} onClick={() => setDirection(item)} className={direction === item ? "selected" : ""}>
                      {item === "both" ? "Both directions" : item === "citing" ? "Citing papers" : "References"}
                    </button>
                  ))}
                </div>
              </div>
              <label className="citation-limit">
                <span className="citation-control-label">PAPERS PER SIDE</span>
                <select value={limit} onChange={(event) => setLimit(event.target.value)}>
                  <option value="12">12 papers</option>
                  <option value="24">24 papers</option>
                  <option value="40">40 papers</option>
                </select>
              </label>
            </div>
          </form>
          <p className="citation-powered">Data source: OpenAlex · Citation relationships are based on indexed scholarly works.</p>
        </section>

        {error && (
          <div className="citation-error" role="alert">
            <div><strong>We couldn't build this network</strong><p>{error}</p></div>
            <button onClick={() => setError("")} aria-label="Dismiss error"><X size={17} /></button>
          </div>
        )}

        {loading && (
          <div className="card citation-loading">
            <LoaderCircle className="animate-spin" size={30} />
            <strong>Mapping scholarly connections</strong>
            <span>Finding citing papers, references and publication details...</span>
          </div>
        )}

        {!data && !loading && !error && (
          <section className="citation-empty card">
            <div className="citation-empty-icon"><Network size={29} /></div>
            <h2>Your citation map starts with one paper.</h2>
            <p>Search by title, DOI or OpenAlex ID. We’ll place the selected paper at the centre and map its references and citing works around it.</p>
            <div className="citation-examples">
              {["Attention Is All You Need", "BERT: Pre-training of Deep Bidirectional Transformers", "10.1038/nature14539"].map((example) => (
                <button key={example} onClick={() => setQuery(example)}>{example}<ArrowUpRight size={13} /></button>
              ))}
            </div>
          </section>
        )}

        {data && !loading && seed && (
          <>
            <section className="citation-stats">
              <article className="card citation-stat">
                <span>NETWORK PAPERS</span><strong>{data.nodes.length}</strong><small>Unique indexed works</small>
              </article>
              <article className="card citation-stat">
                <span>TOTAL CITATIONS</span><strong>{data.meta.totalCiting.toLocaleString()}</strong><small>OpenAlex cited-by count</small>
              </article>
              <article className="card citation-stat">
                <span>REFERENCES FOUND</span><strong>{data.meta.shownReferences}</strong><small>{data.meta.totalReferenceLines} reference entries indexed</small>
              </article>
              <article className="card citation-stat">
                <span>CONNECTIONS</span><strong>{data.edges.length}</strong><small>Verified citation links</small>
              </article>
            </section>

            <section className="citation-layout">
              <div className="citation-main">
                <div className="citation-toolbar">
                  <div>
                    <div className="section-label">INTERACTIVE MAP</div>
                    <h2 className="section-title">Citation network</h2>
                    <p className="section-description">Select a node to inspect its publication details.</p>
                  </div>
                  <div className="citation-map-actions">
                    <button onClick={() => setZoom((value) => Math.max(.65, value - .15))} title="Zoom out"><ZoomOut size={15} /></button>
                    <span>{Math.round(zoom * 100)}%</span>
                    <button onClick={() => setZoom((value) => Math.min(1.6, value + .15))} title="Zoom in"><ZoomIn size={15} /></button>
                    <button onClick={() => { setZoom(1); setSelectedId(seed.id); }} title="Reset view"><RotateCcw size={15} /></button>
                    <button onClick={exportCsv} title="Export CSV"><Download size={15} /></button>
                  </div>
                </div>

                <div className="citation-legend">
                  <span><i style={{ background: COLORS.citing }} /> Citing papers</span>
                  <span><i style={{ background: COLORS.seed }} /> Selected paper</span>
                  <span><i style={{ background: COLORS.reference }} /> References</span>
                  <label><input type="checkbox" checked={showLabels} onChange={(event) => setShowLabels(event.target.checked)} /> Labels</label>
                  <label className="citation-filter"><Filter size={13} />
                    <select value={kindFilter} onChange={(event) => setKindFilter(event.target.value as typeof kindFilter)}>
                      <option value="all">All nodes</option>
                      <option value="citing">Citing only</option>
                      <option value="reference">References only</option>
                    </select>
                  </label>
                </div>

                <div className="citation-canvas">
                  <svg viewBox="0 0 1000 620" role="img" aria-label="Citation network diagram">
                    <defs>
                      <pattern id="citation-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                        <circle cx="1" cy="1" r="1" fill="#cbd5e1" opacity=".55" />
                      </pattern>
                    </defs>
                    <rect width="1000" height="620" fill="url(#citation-grid)" />
                    <g transform={"translate(0 0) translate(500 310) scale(" + zoom + ") translate(-500 -310)"}>
                      {data.edges.map((edge) => {
                        const from = positions.get(edge.source);
                        const to = positions.get(edge.target);
                        if (!from || !to) return null;
                        return <line key={edge.id} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={edge.kind === "cites" ? COLORS.reference : COLORS.citing} strokeWidth="1.5" opacity=".38" />;
                      })}
                      {visibleNodes.map((node) => {
                        const point = positions.get(node.id);
                        if (!point) return null;
                        const isSeed = node.kind === "seed";
                        const active = selectedId === node.id;
                        const color = COLORS[node.kind];
                        const radius = isSeed ? 17 : Math.min(12, 7 + Math.log10(node.citationCount + 1));
                        return (
                          <g key={node.id} onClick={() => setSelectedId(node.id)} role="button" tabIndex={0}
                            onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") setSelectedId(node.id); }}
                            style={{ cursor: "pointer" }}>
                            {active && <circle cx={point.x} cy={point.y} r={radius + 8} fill={color} opacity=".15" />}
                            <circle cx={point.x} cy={point.y} r={radius} fill={color} stroke={active ? "#0f172a" : "#fff"} strokeWidth={active ? 3 : 2} />
                            {showLabels && (
                              <text x={point.x} y={point.y + radius + 15} textAnchor="middle" fontSize={isSeed ? 12 : 9} fontWeight={isSeed ? 700 : 500} fill="#334155">
                                {shortTitle(node.title, isSeed ? 35 : 23)}
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </g>
                    {!visibleNodes.length && <text x="500" y="310" textAnchor="middle" fill="#64748b">No nodes match this filter.</text>}
                  </svg>
                </div>
                <div className="citation-map-foot">
                  <span>Showing {visibleNodes.length} of {data.nodes.length} papers</span>
                  <span>Node size reflects citation count · Click any node for details</span>
                </div>
              </div>

              <aside className="citation-side">
                <div className="card citation-detail-card">
                  <div className="section-label">PAPER DETAILS</div>
                  {selectedNode ? (
                    <>
                      <div className="citation-node-type" style={{ color: COLORS[selectedNode.kind] }}>
                        {selectedNode.kind === "seed" ? "CENTRAL PAPER" : selectedNode.kind === "citing" ? "CITES THE CENTRAL PAPER" : selectedNode.kind === "reference" ? "REFERENCED BY CENTRAL PAPER" : "SHARED CONNECTION"}
                      </div>
                      <h3>{selectedNode.title}</h3>
                      <p className="citation-authors">{selectedNode.authors.slice(0, 5).join(", ") || "Author details unavailable"}</p>
                      <div className="citation-detail-meta">
                        <span><CalendarDays size={13} />{selectedNode.year || "Year n/a"}</span>
                        <span><BookOpen size={13} />{selectedNode.citationCount.toLocaleString()} citations</span>
                      </div>
                      <div className="citation-journal">{selectedNode.journal}</div>
                      <p className="citation-abstract">{selectedNode.abstract || "No abstract is available for this publication in OpenAlex."}</p>
                      {selectedNode.doi && <p className="citation-doi">DOI: {selectedNode.doi.replace(/^https?:\/\/doi.org\//, "")}</p>}
                      <a className="citation-open-link" href={selectedNode.url} target="_blank" rel="noreferrer">Open publication <ExternalLink size={14} /></a>
                    </>
                  ) : (
                    <div className="citation-select-hint"><Network size={24} /><p>Select a node in the map to inspect a paper.</p></div>
                  )}
                </div>
                <div className="card citation-list-card">
                  <div className="section-label">PAPERS IN THIS MAP</div>
                  <div className="citation-node-list">
                    {visibleNodes.map((node) => (
                      <button key={node.id} onClick={() => setSelectedId(node.id)} className={selectedId === node.id ? "active" : ""}>
                        <i style={{ background: COLORS[node.kind] }} />
                        <span><strong>{shortTitle(node.title, 48)}</strong><small>{node.year || "Year n/a"} · {node.citationCount.toLocaleString()} citations</small></span>
                      </button>
                    ))}
                  </div>
                </div>
              </aside>
            </section>
            <p className="citation-source-note">Source: OpenAlex · Fetched {new Date(data.meta.fetchedAt).toLocaleString()} · Citation coverage depends on OpenAlex indexing and may not include every publication.</p>
          </>
        )}

        <footer className="footer">
          <span>RESEARCH PILOT · CITATION NETWORK</span>
          <span>TRACE · EXPLORE · CONNECT</span>
        </footer>
      </div>
    </main>
  );
}
