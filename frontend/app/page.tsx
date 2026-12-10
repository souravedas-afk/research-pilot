
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  Atom,
  Search,
  Bell,
  ChevronDown,
  LayoutDashboard,
  Compass,
  Library,
  Sparkles,
  Network,
  GitCompareArrows,
  FlaskConical,
  Users,
  Settings,
  Plus,
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  FolderKanban,
  Clock3,
  Activity,
  FileText,
  X,
  LogOut,
  UserRound,
  Menu,
  CheckCircle2,
} from "lucide-react";

type Project = {
  id: number;
  title: string;
  category: string;
  papers: number;
  progress: number;
  updated: string;
};

const navigation = [
  { label: "Overview", icon: LayoutDashboard, href: "/" },
  { label: "Discover", icon: Compass, href: "/discover" },
  { label: "My Library", icon: Library, href: "/library" },
  { label: "AI Research Studio", icon: Sparkles, href: "/assistant" },
  { label: "Interactive Citation Network Visualization", icon: Network, href: "/citations" },
  { label: "Compare Papers", icon: GitCompareArrows, href: "/compare" },
  { label: "Feasibility Lab", icon: FlaskConical, href: "/feasibility" },
  { label: "Team", icon: Users, href: "/workspace" },
];

const initialProjects: Project[] = [
  {
    id: 1,
    title: "Machine Learning in Healthcare",
    category: "Artificial Intelligence",
    papers: 24,
    progress: 76,
    updated: "2 hours ago",
  },
  {
    id: 2,
    title: "Sustainable Computing Systems",
    category: "Environmental Science",
    papers: 18,
    progress: 54,
    updated: "Yesterday",
  },
  {
    id: 3,
    title: "Explainable AI Frameworks",
    category: "Computer Science",
    papers: 31,
    progress: 88,
    updated: "3 days ago",
  },
];

const chartData = {
  "7D": [35, 56, 44, 76, 61, 92, 49],
  "30D": [42, 66, 53, 82, 70, 91, 61, 76, 48, 86, 63, 94],
  "90D": [38, 52, 45, 70, 57, 81, 62, 88, 72, 95, 67, 84],
};

export default function Dashboard() {
  const router = useRouter();

  const {
    user,
    loading,
    isGuest,
    logout,
    exitGuestMode,
  } = useAuth();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const displayName = isGuest
    ? "Guest Researcher"
    : user?.displayName || user?.email?.split("@")[0] || "Researcher";

  const initials = isGuest
    ? "G"
    : displayName
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

  const [projects, setProjects] = useState(initialProjects);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<"7D" | "30D" | "90D">("7D");
  const [modalOpen, setModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [category, setCategory] = useState("General Research");

useEffect(() => {
  if (!loading && !user && !isGuest) {
    router.replace("/login");
  }
}, [loading, user, isGuest, router]);

  

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    return projects.filter(
      (project) =>
        project.title.toLowerCase().includes(query) ||
        project.category.toLowerCase().includes(query)
    );
  }, [projects, search]);

  function handleCreateProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!projectName.trim()) return;

    const newItem: Project = {
      id: Date.now(),
      title: projectName.trim(),
      category,
      papers: 0,
      progress: 0,
      updated: "Just created",
    };

    setProjects((previous) => [newItem, ...previous]);
    setProjectName("");
    setCategory("General Research");
    setModalOpen(false);
  }

if (loading || (!user && !isGuest)) {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#f6f7f9",
        color: "#172033",
        fontFamily: "Arial, sans-serif",
      }}
    >
      Loading Research Pilot...
    </main>
  );
}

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
            <div className="brand-subtitle">
              INTELLIGENT RESEARCH
            </div>
          </div>
        </Link>

        <div className="global-search">
          <Search size={16} className="search-icon" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your research projects..."
            aria-label="Search projects"
          />
        </div>

        <div className="top-actions">
          <button
            className="icon-button"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            aria-label="Notifications"
          >
            <Bell size={18} />
            <span className="notification-dot" />
          </button>

          
<div className="profile-wrapper">
  <button
    className="profile-button"
    onClick={() => setProfileMenuOpen(!profileMenuOpen)}
    aria-expanded={profileMenuOpen}
    aria-label="Open account menu"
  >
    <div className="avatar">{initials}</div>

    <span className="hidden sm:inline text-xs font-semibold">
      {displayName}
    </span>

    <ChevronDown size={14} />
  </button>

  {profileMenuOpen && (
    <div className="profile-dropdown">
      <div className="profile-dropdown-info">
        <strong>{displayName}</strong>
        <span>
          {isGuest ? "Guest access" : user?.email}
        </span>
      </div>

      <div className="profile-dropdown-divider" />

      <button
        className="profile-dropdown-action"
        onClick={async () => {
          setProfileMenuOpen(false);

          if (isGuest) {
            exitGuestMode();
          } else {
            await logout();
          }

          router.replace("/login");
        }}
      >
        <LogOut size={16} />
        {isGuest ? "Exit Guest" : "Logout"}
      </button>

      {isGuest && (
        <Link
          href="/login"
          className="profile-dropdown-action"
        >
          <UserRound size={16} />
          Sign in to your account
        </Link>
      )}
    </div>
  )}
</div>

        </div>
      </header>

      {/* HORIZONTAL NAVIGATION */}
      <nav className="navbar">
        {navigation.map((item, index) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${index === 0 ? "active" : ""}`}
              onClick={() => setMobileMenuOpen(false)}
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

      {/* MOBILE MENU */}
      {mobileMenuOpen && (
        <div className="fixed inset-x-0 top-[113px] z-50 border-b bg-white p-4 shadow-lg md:hidden">
          <div className="grid grid-cols-2 gap-2">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-lg p-3 text-xs text-slate-600 hover:bg-orange-50"
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* NOTIFICATIONS */}
      {notificationsOpen && (
        <>
          <button
            className="fixed inset-0 z-[80] cursor-default"
            aria-label="Close notifications"
            onClick={() => setNotificationsOpen(false)}
          />

          <div className="notification-panel">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Notifications</h3>
              <button onClick={() => setNotificationsOpen(false)}>
                <X size={17} />
              </button>
            </div>

            <div className="mt-4 rounded-lg bg-orange-50 p-3">
              <div className="flex gap-2">
                <Sparkles size={16} className="text-orange-600" />
                <div>
                  <p className="text-xs font-bold">
                    Welcome to Research Pilot
                  </p>
                  <p className="mt-1 text-[11px] leading-5 text-slate-500">
                    Your research workspace is ready.
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-3 text-center text-[10px] text-slate-400">
              Demo notification
            </p>
          </div>
        </>
      )}

      {/* MAIN CONTENT */}
      <div className="page-container">

        {/* WELCOME */}
        <section className="welcome-section fade-in">
          <div>
            <div className="eyebrow">
              <span className="eyebrow-dot" />
              YOUR RESEARCH COMMAND CENTER
            </div>

            <h1 className="welcome-title">
              Good evening, Sourave.
            </h1>

            <p className="welcome-description">
              Discover knowledge, organize literature and move your
              research forward.
            </p>
          </div>

          <button
            className="primary-button"
            onClick={() => setModalOpen(true)}
          >
            <Plus size={17} />
            Create research project
            <ArrowUpRight size={15} />
          </button>
        </section>

        {/* RESEARCH DISCOVERY */}
        <section className="discovery-banner">
          <div className="banner-content">
            <div className="eyebrow" style={{ color: "#FDBA74" }}>
              <Sparkles size={15} />
              RESEARCH DISCOVERY
            </div>

            <h2 className="banner-title">
              What are you investigating today?
            </h2>

            <p className="banner-description">
              Explore scholarly papers, authors and research topics.
            </p>
          </div>

          <Link href="/discover" className="banner-search">
            <Search size={19} />
            <span>Search academic literature...</span>
            <ArrowUpRight size={16} />
          </Link>
        </section>

        {/* STATISTICS */}
        <section className="stats-grid">
          {[
            {
              label: "PAPERS COLLECTED",
              value: "073",
              detail: "12 added this month",
              icon: BookOpen,
              style: "orange-bg",
            },
            {
              label: "ACTIVE PROJECTS",
              value: String(projects.length + 5).padStart(2, "0"),
              detail: "Across research topics",
              icon: FolderKanban,
              style: "blue-bg",
            },
            {
              label: "RESEARCH HOURS",
              value: "126",
              detail: "Time invested",
              icon: Clock3,
              style: "green-bg",
            },
            {
              label: "KNOWLEDGE LINKS",
              value: "241",
              detail: "Connected concepts",
              icon: Network,
              style: "sky-bg",
            },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <article key={stat.label} className="card stat-card">
                <div className="stat-top">
                  <span className="stat-label">{stat.label}</span>
                  <div className={`stat-icon ${stat.style}`}>
                    <Icon size={18} />
                  </div>
                </div>

                <div className="stat-value">{stat.value}</div>
                <div className="stat-detail">{stat.detail}</div>
              </article>
            );
          })}
        </section>

        {/* ANALYTICS */}
        <section className="analytics-grid">

          {/* CHART */}
          <article className="card analytics-card">
            <div className="chart-header">
              <div>
                <div className="eyebrow">
                  <Activity size={15} />
                  RESEARCH ANALYTICS
                </div>

                <h2 className="section-title">
                  Research activity
                </h2>

                <p className="section-description">
                  Your research engagement over time
                </p>
              </div>

              <div className="range-selector">
                {(["7D", "30D", "90D"] as const).map((item) => (
                  <button
                    key={item}
                    onClick={() => setRange(item)}
                    className={`range-button ${
                      range === item ? "selected" : ""
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="chart">
              {chartData[range].map((value, index) => (
                <div className="chart-column" key={index}>
                  <div
                    className={`chart-bar ${
                      index === chartData[range].length - 2
                        ? "highlight"
                        : ""
                    }`}
                    style={{ height: `${value}%` }}
                    title={`Activity: ${value}`}
                  />

                  <span className="chart-day">
                    {range === "7D"
                      ? ["M", "T", "W", "T", "F", "S", "S"][index]
                      : index + 1}
                  </span>
                </div>
              ))}
            </div>

            <div className="chart-footer">
              <div>
                <span className="chart-average">6.4h</span>
                <span> average daily activity</span>
              </div>

              <span style={{ color: "#16a34a" }}>
                <ArrowUpRight size={14} style={{ display: "inline" }} />
                Activity overview
              </span>
            </div>
          </article>

          {/* AI STUDIO */}
          <article className="ai-card">
            <div className="ai-card-content">
              <div className="eyebrow" style={{ color: "#FDBA74" }}>
                <Sparkles size={16} />
                AI RESEARCH STUDIO
              </div>

              <h2 className="ai-title">
                Turn complex research into clear insights.
              </h2>

              <p className="ai-description">
                Understand scholarly papers, extract important
                findings and organize your literature with AI assistance.
              </p>

              <Link href="/assistant" className="ai-link">
                OPEN RESEARCH STUDIO
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </article>
        </section>

        {/* RESEARCH PROJECTS */}
        <section className="projects-section">
          <div className="section-heading">
            <div>
              <p className="section-label">YOUR KNOWLEDGE BASE</p>
              <h2 className="section-title" style={{ fontSize: 21 }}>
                Research projects
              </h2>
              <p className="section-description">
                Manage your ongoing research activities
              </p>
            </div>

            <button
              className="secondary-button"
              onClick={() => setModalOpen(true)}
            >
              <Plus size={15} />
              New project
            </button>
          </div>

          <div className="card project-table">
            <div className="table-header">
              <span>PROJECT</span>
              <span>PAPERS</span>
              <span>PROGRESS</span>
              <span>UPDATED</span>
            </div>

            {filteredProjects.length > 0 ? (
              filteredProjects.map((project) => (
                <article key={project.id} className="project-row">
                  <div className="project-name">
                    <div className="project-icon">
                      <FolderKanban size={19} />
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <div className="project-title">
                        {project.title}
                      </div>
                      <div className="project-category">
                        {project.category}
                      </div>
                    </div>
                  </div>

                  <div className="project-meta">
                    <BookOpen
                      size={13}
                      style={{ display: "inline", marginRight: 5 }}
                    />
                    {project.papers} papers
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Progress</span>
                      <span>{project.progress}%</span>
                    </div>

                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="project-meta">
                    <Clock3
                      size={13}
                      style={{ display: "inline", marginRight: 5 }}
                    />
                    {project.updated}
                  </div>
                </article>
              ))
            ) : (
              <div className="p-10 text-center text-sm text-slate-500">
                No matching projects found.
              </div>
            )}
          </div>
        </section>

        {/* FEATURE CARDS */}
        <section className="feature-grid">

          <article className="card feature-card">
            <div className="feature-header">
              <div className="stat-icon orange-bg">
                <Network size={20} />
              </div>

              <div>
                <p className="section-label">
                  KNOWLEDGE INTELLIGENCE
                </p>
                <h3 className="section-title" style={{ fontSize: 14 }}>
                  Knowledge Graph
                </h3>
              </div>
            </div>

            <div className="graph-preview">
              <svg viewBox="0 0 500 130" aria-label="Illustrative research network">
                <g stroke="#CBD5E1" strokeWidth="1.5">
                  <path d="M65 65 L165 25 L260 70 L370 25 L445 75" />
                  <path d="M65 65 L155 110 L260 70 L365 110 L445 75" />
                  <path d="M165 25 L155 110 M370 25 L365 110" />
                </g>

                <g>
                  <circle cx="65" cy="65" r="10" fill="#F97316" />
                  <circle cx="165" cy="25" r="8" fill="#6366F1" />
                  <circle cx="155" cy="110" r="7" fill="#0D9488" />
                  <circle cx="260" cy="70" r="15" fill="#F97316" />
                  <circle cx="370" cy="25" r="8" fill="#0D9488" />
                  <circle cx="365" cy="110" r="8" fill="#6366F1" />
                  <circle cx="445" cy="75" r="10" fill="#F97316" />
                </g>
              </svg>
            </div>

            <p className="feature-description">
              Explore relationships between academic papers,
              research topics and authors.
            </p>

            <Link href="/citations" className="feature-link">
              Explore connections <ArrowRight size={14} />
            </Link>
          </article>

          <article className="card feature-card">
            <div className="feature-header">
              <div className="stat-icon blue-bg">
                <FileText size={20} />
              </div>

              <div>
                <p className="section-label">
                  LITERATURE DISCOVERY
                </p>
                <h3 className="section-title" style={{ fontSize: 14 }}>
                  Find your next paper
                </h3>
              </div>
            </div>

            <div className="graph-preview" style={{ padding: 17 }}>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <Search size={15} color="#F97316" />
                Research discovery
              </div>

              <p className="mt-3 text-[11px] leading-5 text-slate-400">
                Search academic literature by title, author, keyword or DOI.
              </p>
            </div>

            <p className="feature-description">
              Explore academic publications and organize relevant
              research in your library.
            </p>

            <Link href="/discover" className="feature-link">
              Open discovery engine <ArrowRight size={14} />
            </Link>
          </article>
        </section>

        {/* FOOTER */}
        <footer className="footer">
          <span>RESEARCH PILOT · INTELLIGENT RESEARCH WORKSPACE</span>
          <span>DISCOVER · ANALYZE · CONNECT</span>
        </footer>
      </div>

      {/* CREATE PROJECT MODAL */}
      {modalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <form className="modal" onSubmit={handleCreateProject}>
            <div className="flex items-start justify-between">
              <div>
                <div className="stat-icon orange-bg">
                  <FolderKanban size={20} />
                </div>

                <h2 className="mt-4 text-xl font-bold text-slate-900">
                  Create research project
                </h2>

                <p className="mt-2 text-xs text-slate-500">
                  Start organizing your next research direction.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={19} />
              </button>
            </div>

            <label className="modal-label">Project name</label>

            <input
              required
              autoFocus
              className="modal-input"
              placeholder="e.g. AI in healthcare"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
            />

            <label className="modal-label">Research category</label>

            <select
              className="modal-input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>General Research</option>
              <option>Artificial Intelligence</option>
              <option>Computer Science</option>
              <option>Environmental Science</option>
              <option>Healthcare</option>
              <option>Engineering</option>
              <option>Social Science</option>
            </select>

            <div className="mt-7 flex justify-end gap-2">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>

              <button type="submit" className="primary-button">
                <Plus size={15} />
                Create project
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
