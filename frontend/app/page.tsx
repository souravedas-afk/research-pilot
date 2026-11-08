
"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock3,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Lightbulb,
  Menu,
  MoreHorizontal,
  Network,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
  TrendingUp,
} from "lucide-react";

const navigation = [
  {
    label: "WORKSPACE",
    items: [
      { name: "Overview", icon: LayoutDashboard },
      { name: "Discover Papers", icon: Search },
      { name: "My Library", icon: BookOpen },
    ],
  },
  {
    label: "RESEARCH TOOLS",
    items: [
      { name: "AI Assistant", icon: Sparkles },
      { name: "Comparison Matrix", icon: SlidersHorizontal },
      { name: "Citation Network", icon: Network },
      { name: "Feasibility Analyzer", icon: Lightbulb },
    ],
  },
  {
    label: "COLLABORATION",
    items: [
      { name: "Workspace", icon: Users },
    ],
  },
];

const initialPapers = [
  {
    id: 1,
    title: "Large Language Models for Scientific Research: A Comprehensive Survey",
    authors: "Chen, Wang, Zhang et al.",
    journal: "Artificial Intelligence Review",
    year: "2025",
    type: "Survey",
    color: "purple",
    initials: "AI",
    saved: true,
  },
  {
    id: 2,
    title: "Deep Learning Approaches for Medical Image Analysis",
    authors: "Rahman, Ahmed, Kumar et al.",
    journal: "IEEE Transactions on Medical Imaging",
    year: "2024",
    type: "Research",
    color: "blue",
    initials: "DL",
    saved: false,
  },
  {
    id: 3,
    title: "Retrieval-Augmented Generation for Knowledge-Intensive Tasks",
    authors: "Lewis, Perez, Piktus et al.",
    journal: "Advances in Neural Information Processing Systems",
    year: "2024",
    type: "Research",
    color: "orange",
    initials: "RAG",
    saved: true,
  },
];

const stats = [
  {
    label: "Papers collected",
    value: "128",
    change: "+12 this week",
    icon: BookOpen,
    color: "purple",
  },
  {
    label: "AI summaries",
    value: "36",
    change: "+8 this week",
    icon: Sparkles,
    color: "blue",
  },
  {
    label: "Research projects",
    value: "04",
    change: "2 in progress",
    icon: FolderOpen,
    color: "orange",
  },
  {
    label: "Team contributions",
    value: "24",
    change: "+6 this week",
    icon: Users,
    color: "green",
  },
];

export default function Home() {
  const [activePage, setActivePage] = useState("Overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [papers, setPapers] = useState(initialPapers);
  const [showModal, setShowModal] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [notice, setNotice] = useState("");

  const filteredPapers = useMemo(() => {
    return papers.filter((paper) =>
      `${paper.title} ${paper.authors} ${paper.journal}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
    );
  }, [papers, searchQuery]);

  function toggleBookmark(id: number) {
    setPapers((current) =>
      current.map((paper) =>
        paper.id === id ? { ...paper, saved: !paper.saved } : paper
      )
    );
  }

  function createProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!projectName.trim()) return;

    setNotice(`"${projectName}" workspace created successfully.`);
    setProjectName("");
    setShowModal(false);

    window.setTimeout(() => setNotice(""), 3500);
  }

  return (
    <div className="app-shell">
      {mobileMenu && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
          aria-label="Close navigation"
        />
      )}

      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <Sparkles size={21} strokeWidth={2.3} />
          </div>
          <div className="brand-copy">
            <span className="brand-name">research<span>pilot</span></span>
            <span className="brand-caption">YOUR RESEARCH COMPANION</span>
          </div>
          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <button className="workspace-switcher">
          <div className="workspace-avatar">RP</div>
          <div className="workspace-info">
            <strong>Personal Workspace</strong>
            <span>Free workspace</span>
          </div>
          <ChevronDown size={16} />
        </button>

        <div className="sidebar-navigation">
          {navigation.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-label">{group.label}</p>

              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.name;

                return (
                  <button
                    key={item.name}
                    className={`nav-item ${active ? "nav-item-active" : ""}`}
                    onClick={() => {
                      setActivePage(item.name);
                      setMobileMenu(false);
                    }}
                  >
                    <Icon size={18} strokeWidth={1.8} />
                    <span>{item.name}</span>
                    {item.name === "Workspace" && (
                      <span className="nav-count">3</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-icon">
              <CircleHelp size={19} />
            </div>
            <div>
              <strong>Need some help?</strong>
              <span>Explore our guide</span>
            </div>
            <ArrowUpRight size={15} />
          </div>

          <button className="profile-button">
            <div className="profile-avatar">SD</div>
            <div className="profile-info">
              <strong>Sourave Das</strong>
              <span>Project Lead</span>
            </div>
            <MoreHorizontal size={19} />
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setMobileMenu(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>
            <div className="breadcrumb">
              <span>Workspace</span>
              <span className="breadcrumb-separator">/</span>
              <strong>{activePage}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="global-search">
              <Search size={17} />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search anything..."
                aria-label="Search research papers"
              />
              <kbd>⌘ K</kbd>
            </div>

            <button className="icon-button notification-button" aria-label="Notifications">
              <Bell size={19} />
              <span className="notification-dot" />
            </button>

            <div className="topbar-divider" />

            <div className="topbar-user">
              <div className="profile-avatar">SD</div>
              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-section">
            <div>
              <div className="welcome-date">
                <CalendarDays size={14} />
                FRIDAY, NOVEMBER 6, 2026
              </div>

              <h1>
                Good to see you, Sourave <span>✦</span>
              </h1>

              <p>
                Your research journey continues. Here&apos;s what&apos;s
                happening in your workspace.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={() => setShowModal(true)}
            >
              <Plus size={18} />
              New Research
            </button>
          </section>

          <section className="stats-grid">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <article className="stat-card" key={stat.label}>
                  <div className="stat-card-top">
                    <span>{stat.label}</span>
                    <div className={`stat-icon ${stat.color}`}>
                      <Icon size={19} />
                    </div>
                  </div>

                  <div className="stat-card-bottom">
                    <strong>{stat.value}</strong>
                    <span className="stat-change">
                      <TrendingUp size={13} />
                      {stat.change}
                    </span>
                  </div>
                </article>
              );
            })}
          </section>

          <section className="content-grid">
            <div className="content-main">
              <div className="section-heading">
                <div>
                  <h2>Recent research</h2>
                  <p>Continue exploring your collected knowledge.</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActivePage("My Library")}
                >
                  View library <ArrowRight size={15} />
                </button>
              </div>

              <div className="paper-list">
                {filteredPapers.length > 0 ? (
                  filteredPapers.map((paper) => (
                    <article className="paper-card" key={paper.id}>
                      <div className={`paper-icon ${paper.color}`}>
                        {paper.initials}
                      </div>

                      <div className="paper-content">
                        <div className="paper-meta">
                          <span className={`paper-type ${paper.color}`}>
                            {paper.type}
                          </span>
                          <span>{paper.year}</span>
                        </div>

                        <h3>{paper.title}</h3>

                        <p className="paper-authors">{paper.authors}</p>

                        <div className="paper-footer">
                          <span>
                            <FileText size={14} />
                            {paper.journal}
                          </span>
                        </div>
                      </div>

                      <button
                        className={`bookmark-button ${paper.saved ? "bookmarked" : ""}`}
                        onClick={() => toggleBookmark(paper.id)}
                        aria-label={paper.saved ? "Remove bookmark" : "Bookmark paper"}
                      >
                        <Bookmark size={18} fill={paper.saved ? "currentColor" : "none"} />
                      </button>
                    </article>
                  ))
                ) : (
                  <div className="empty-state">
                    <Search size={25} />
                    <strong>No papers found</strong>
                    <span>Try another search term.</span>
                  </div>
                )}
              </div>

              <section className="activity-section">
                <div className="section-heading">
                  <div>
                    <h2>Recent activity</h2>
                    <p>Updates from your research workspace.</p>
                  </div>
                  <button className="icon-button" aria-label="More activity options">
                    <MoreHorizontal size={20} />
                  </button>
                </div>

                <div className="activity-list">
                  <div className="activity-item">
                    <div className="activity-icon purple">
                      <Sparkles size={17} />
                    </div>
                    <div className="activity-text">
                      <p><strong>AI summary generated</strong> for a research paper</p>
                      <span>Large Language Models for Scientific Research</span>
                    </div>
                    <time>2h ago</time>
                  </div>

                  <div className="activity-item">
                    <div className="activity-icon blue">
                      <Bookmark size={17} />
                    </div>
                    <div className="activity-text">
                      <p><strong>New paper saved</strong> to your library</p>
                      <span>Deep Learning Approaches for Medical Image Analysis</span>
                    </div>
                    <time>5h ago</time>
                  </div>

                  <div className="activity-item">
                    <div className="activity-icon green">
                      <CheckCircle2 size={17} />
                    </div>
                    <div className="activity-text">
                      <p><strong>Research task completed</strong></p>
                      <span>Literature review – Phase 1</span>
                    </div>
                    <time>Yesterday</time>
                  </div>
                </div>
              </section>
            </div>

            <aside className="content-aside">
              <section className="ai-card">
                <div className="ai-card-top">
                  <div className="ai-symbol">
                    <Sparkles size={21} />
                  </div>
                  <span className="ai-status">
                    <span /> AI POWERED
                  </span>
                </div>

                <h2>Your research,<br />with a little intelligence.</h2>
                <p>
                  Ask questions, summarize papers and discover insights
                  across your research materials.
                </p>

                <button
                  className="ai-button"
                  onClick={() => setActivePage("AI Assistant")}
                >
                  Open AI Assistant <ArrowUpRight size={16} />
                </button>

                <div className="ai-decoration ai-decoration-one" />
                <div className="ai-decoration ai-decoration-two" />
              </section>

              <section className="quick-actions">
                <div className="section-heading">
                  <div>
                    <h2>Quick access</h2>
                    <p>Tools for your next discovery.</p>
                  </div>
                </div>

                <button onClick={() => setActivePage("Discover Papers")}>
                  <div className="quick-icon blue">
                    <Search size={18} />
                  </div>
                  <div>
                    <strong>Discover papers</strong>
                    <span>Find academic literature</span>
                  </div>
                  <ArrowUpRight size={16} />
                </button>

                <button onClick={() => setActivePage("Comparison Matrix")}>
                  <div className="quick-icon purple">
                    <SlidersHorizontal size={18} />
                  </div>
                  <div>
                    <strong>Compare research</strong>
                    <span>Analyze multiple papers</span>
                  </div>
                  <ArrowUpRight size={16} />
                </button>

                <button onClick={() => setActivePage("Citation Network")}>
                  <div className="quick-icon orange">
                    <Network size={18} />
                  </div>
                  <div>
                    <strong>Citation network</strong>
                    <span>Explore paper connections</span>
                  </div>
                  <ArrowUpRight size={16} />
                </button>
              </section>

              <section className="progress-card">
                <div className="progress-heading">
                  <div>
                    <h3>Weekly activity</h3>
                    <span>Your research consistency</span>
                  </div>
                  <Activity size={19} />
                </div>

                <div className="progress-number">
                  <strong>76%</strong>
                  <span>This week</span>
                </div>

                <div className="progress-track">
                  <div className="progress-fill" />
                </div>

                <div className="progress-footer">
                  <span><Clock3 size={13} /> 5 days active</span>
                  <span>Great progress!</span>
                </div>
              </section>
            </aside>
          </section>

          <footer className="dashboard-footer">
            <span>© 2026 Research Pilot</span>
            <span>Built for curious minds <span className="footer-heart">✦</span></span>
          </footer>
        </div>
      </main>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <form
            className="project-modal"
            onSubmit={createProject}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div className="modal-icon"><Plus size={20} /></div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setShowModal(false)}
                aria-label="Close dialog"
              >
                <X size={19} />
              </button>
            </div>

            <h2>Start a new research project</h2>
            <p>Give your next research journey a name.</p>

            <label htmlFor="project-name">Project name</label>
            <input
              id="project-name"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. AI in Healthcare"
              autoFocus
            />

            <button className="primary-button modal-submit" type="submit">
              Create workspace <ArrowRight size={17} />
            </button>
          </form>
        </div>
      )}

      {notice && (
        <div className="toast">
          <CheckCircle2 size={18} />
          {notice}
        </div>
      )}
    </div>
  );
}
