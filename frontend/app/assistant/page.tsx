
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Atom, Search, Bell, ChevronDown, LayoutDashboard,
  Compass, Library, Sparkles, Network, GitCompareArrows,
  FlaskConical, Users, Settings, FileText, BookOpen,
  BrainCircuit, Lightbulb, Microscope, Target,
  Upload, X, File, Clock3, ArrowUpRight, ShieldCheck
} from "lucide-react";

const navigation = [
  { label: "Overview", icon: LayoutDashboard, href: "/" },
  { label: "Discover", icon: Compass, href: "/discover" },
  { label: "My Library", icon: Library, href: "/library" },
  { label: "AI Research Studio", icon: Sparkles, href: "/assistant" },
  { label: "Knowledge Graph", icon: Network, href: "/citations" },
  { label: "Compare Papers", icon: GitCompareArrows, href: "/compare" },
  { label: "Feasibility Lab", icon: FlaskConical, href: "/feasibility" },
  { label: "Team", icon: Users, href: "/workspace" },
];

const tools = [
  {
    id: "summary",
    name: "Paper Summarizer",
    description: "Create concise summaries of academic papers.",
    icon: FileText,
  },
  {
    id: "concept",
    name: "Concept Explainer",
    description: "Understand difficult academic concepts.",
    icon: Lightbulb,
  },
  {
    id: "methodology",
    name: "Methodology Extractor",
    description: "Identify methods, samples and research design.",
    icon: Microscope,
  },
  {
    id: "findings",
    name: "Key Findings",
    description: "Extract important results and conclusions.",
    icon: Target,
  },
  {
    id: "gaps",
    name: "Research Gap Finder",
    description: "Explore limitations and potential research gaps.",
    icon: BrainCircuit,
  },
  {
    id: "questions",
    name: "Question Generator",
    description: "Generate possible academic research questions.",
    icon: Sparkles,
  },
];

export default function AssistantPage() {
  const [selectedTool, setSelectedTool] = useState("summary");
  const [researchText, setResearchText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [notice, setNotice] = useState("");

  const activeTool = tools.find(tool => tool.id === selectedTool)!;

  function handlePrepare(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!researchText.trim() && !file) {
      setNotice("Please enter research text or select a document first.");
      return;
    }

    setNotice(
      "Your input is ready. AI processing will be enabled after the secure AI backend is connected."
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
              className={`nav-link ${
                item.href === "/assistant" ? "active" : ""
              }`}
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

      <div className="page-container studio-page">

        {/* HERO */}
        <section className="studio-hero">
          <div className="studio-hero-content">
            <div className="eyebrow" style={{ color: "#FDBA74" }}>
              <Sparkles size={15} />
              INTELLIGENT RESEARCH WORKSPACE
            </div>

            <h1>
              Think deeper.
              <br />
              Research smarter.
            </h1>

            <p>
              Your academic research companion. Explore complex ideas,
              understand scientific literature and develop stronger
              research directions.
            </p>
          </div>
        </section>

        {/* MAIN LAYOUT */}
        <div className="studio-layout">

          <div className="studio-main">

            {/* INPUT PANEL */}
            <section className="card studio-panel">
              <div className="eyebrow">
                <BrainCircuit size={15} />
                START YOUR ANALYSIS
              </div>

              <h2 className="studio-panel-title mt-3">
                What are we researching today?
              </h2>

              <p className="studio-panel-description">
                Provide academic text, a research question or a paper
                to prepare your analysis.
              </p>

              <form onSubmit={handlePrepare}>

                <textarea
                  className="studio-input"
                  value={researchText}
                  onChange={e => {
                    setResearchText(e.target.value);
                    setNotice("");
                  }}
                  placeholder="Paste your research paper, abstract, research question or academic text here..."
                />

                {/* FILE UPLOAD */}
                <label className="studio-upload">
                  <Upload size={23} color="#F97316" />

                  <strong>
                    {file ? file.name : "Upload a research document"}
                  </strong>

                  <span>
                    {file
                      ? `${(file.size / 1024 / 1024).toFixed(2)} MB`
                      : "Select a PDF, DOCX or TXT file"}
                  </span>

                  <input
                    type="file"
                    accept=".pdf,.docx,.txt"
                    hidden
                    onChange={e => {
                      const selected = e.target.files?.[0] || null;

                      if (selected && selected.size > 15 * 1024 * 1024) {
                        setFile(null);
                        setNotice("Please select a file smaller than 15 MB.");
                        e.target.value = "";
                        return;
                      }

                      setFile(selected);
                      setNotice("");
                    }}
                  />
                </label>

                {file && (
                  <div className="mt-3 flex items-center justify-between rounded-lg border border-slate-100 p-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <File size={17} color="#F97316" />
                      <span className="truncate text-xs text-slate-600">
                        {file.name}
                      </span>
                    </div>

                    <button
                      type="button"
                      aria-label="Remove uploaded file"
                      onClick={() => setFile(null)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}

                {/* SELECT TOOL */}
                <div className="mt-6">
                  <h3 className="studio-panel-title">
                    Choose your research tool
                  </h3>

                  <p className="studio-panel-description">
                    Select the type of analysis you want to prepare.
                  </p>

                  <div className="studio-tool-grid">
                    {tools.map(tool => {
                      const Icon = tool.icon;

                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => setSelectedTool(tool.id)}
                          className={`studio-tool ${
                            selectedTool === tool.id ? "selected" : ""
                          }`}
                        >
                          <div className="studio-tool-icon">
                            <Icon size={18} />
                          </div>

                          <div>
                            <div className="studio-tool-name">
                              {tool.name}
                            </div>
                            <div className="studio-tool-description">
                              {tool.description}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {notice && (
                  <div className="studio-notice" role="status">
                    {notice}
                  </div>
                )}

                <div className="studio-submit">
                  <div className="flex items-center gap-2 text-[10px] text-slate-400">
                    <ShieldCheck size={15} color="#16A34A" />
                    Secure processing will be configured through the backend.
                  </div>

                  <button type="submit" className="studio-primary-button">
                    <Sparkles size={15} />
                    Prepare analysis
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              </form>
            </section>

            {/* SELECTED TOOL */}
            <section className="card studio-panel">
              <div className="flex items-center gap-3">
                <div className="stat-icon orange-bg">
                  <activeTool.icon size={21} />
                </div>

                <div>
                  <p className="section-label">SELECTED RESEARCH TOOL</p>
                  <h3 className="studio-panel-title">
                    {activeTool.name}
                  </h3>
                </div>
              </div>

              <p className="studio-panel-description mt-4">
                {activeTool.description}
              </p>

              <div className="studio-notice">
                This is currently the interface preview. Real AI analysis
                and generated results will be activated after connecting
                the AI provider and backend.
              </div>
            </section>
          </div>

          {/* SIDEBAR */}
          <aside className="studio-sidebar">

            <section className="card studio-sidebar-card">
              <div className="eyebrow">
                <Sparkles size={14} />
                RESEARCH CAPABILITIES
              </div>

              <div className="mt-3">
                {[
                  {
                    icon: BookOpen,
                    title: "Literature understanding",
                    desc: "Understand academic publications",
                  },
                  {
                    icon: BrainCircuit,
                    title: "AI-assisted analysis",
                    desc: "Extract meaningful insights",
                  },
                  {
                    icon: Target,
                    title: "Research development",
                    desc: "Explore research opportunities",
                  },
                ].map(item => {
                  const Icon = item.icon;

                  return (
                    <div className="studio-sidebar-item" key={item.title}>
                      <div className="studio-sidebar-icon">
                        <Icon size={16} />
                      </div>
                      <div>
                        <strong>{item.title}</strong>
                        <span>{item.desc}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card studio-sidebar-card">
              <div className="flex items-center justify-between">
                <h3 className="studio-panel-title">
                  Recent activity
                </h3>
                <Clock3 size={16} color="#94A3B8" />
              </div>

              <div className="studio-history-empty">
                <FileText size={23} className="mx-auto mb-3" />
                Your analysis history will appear here once AI processing
                is connected.
              </div>
            </section>

            <section className="card studio-sidebar-card">
              <div className="eyebrow">
                <Lightbulb size={14} />
                RESEARCH TIP
              </div>

              <p className="mt-3 text-xs font-semibold leading-6 text-slate-700">
                Start with a clear research question.
              </p>

              <p className="mt-2 text-[10px] leading-6 text-slate-400">
                A focused research question helps you identify relevant
                literature, select suitable methods and define the scope
                of your investigation.
              </p>

              <Link
                href="/discover"
                className="mt-4 flex items-center gap-2 text-[10px] font-bold text-orange-600"
              >
                Discover academic papers
                <ArrowUpRight size={13} />
              </Link>
            </section>
          </aside>
        </div>

        <footer className="footer">
          <span>RESEARCH PILOT · AI RESEARCH STUDIO</span>
          <span>UNDERSTAND · ANALYZE · DISCOVER</span>
        </footer>
      </div>
    </main>
  );
}
