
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
  const [isAnalyzing, setIsAnalyzing] = useState(false);
const [analysisResult, setAnalysisResult] = useState("");
const [analysisError, setAnalysisError] = useState("");

  const activeTool = tools.find(tool => tool.id === selectedTool)!;

  
async function handlePrepare(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();

  if (!researchText.trim()) {
    setNotice(
      file
        ? "Document text extraction is not connected yet. Please paste the research text into the text area."
        : "Please enter your research text or research question first."
    );
    return;
  }

  setNotice("");
  setAnalysisError("");
  setAnalysisResult("");
  setIsAnalyzing(true);

  const instructions: Record<string, string> = {
    summary:
      "Create a comprehensive academic paper summary. Include research objectives, background, methodology, major findings, conclusions and limitations.",

    concept:
      "Explain the academic concepts in the supplied text clearly. Define technical terms and provide relevant examples.",

    methodology:
      "Extract the research methodology. Identify research design, approach, data sources, sampling, participants, instruments, analysis techniques and limitations. Do not invent missing information.",

    findings:
      "Extract and organize the key findings, results, conclusions and implications. Distinguish reported findings from interpretations.",

    gaps:
      "Identify potential research gaps based on the supplied text. Examine limitations, unexplored areas, methodological weaknesses and future research directions. Distinguish explicit limitations from your own inferred research opportunities.",

    questions:
      "Generate relevant, academically useful research questions based on the supplied text. Include a mixture of broad and specific questions and explain their research relevance.",
  };

  

const prompt = `
You are Research Pilot, an advanced academic research assistant.

Selected tool: ${activeTool.name}

Task:
${instructions[selectedTool]}

GENERAL INSTRUCTIONS:
- Provide meaningful, detailed academic analysis.
- Use professional university-level academic language.
- Organize answers with clear headings and subheadings.
- Use bullet points and numbered sections where appropriate.
- Avoid unnecessary repetition and irrelevant explanations.
- Never invent facts, statistics, findings or references.
- Clearly distinguish unavailable information from actual findings.
- Adjust the answer length according to the selected tool.

PAPER SUMMARIZER:
Prepare a comprehensive academic summary of approximately 250-350 words when the source material supports it.

Include:
1. Research Background
2. Research Objectives
3. Research Methodology
4. Key Findings
5. Conclusion
6. Research Limitations

Explain the important points rather than simply listing them.
Do not invent findings or conclusions absent from the source.

CONCEPT EXPLAINER:
Provide detailed but understandable explanations, definitions and relevant examples.

METHODOLOGY EXTRACTOR:
Use these sections:
1. Research Design
2. Research Approach
3. Sample and Participants
4. Data Collection
5. Data Analysis
6. Missing Methodological Information

Target approximately 150-220 words when supported by the source.

KEY FINDINGS:
Explain the major findings, supporting evidence and implications.
Target approximately 180-250 words when supported by the source.

RESEARCH GAP FINDER:
Identify explicit limitations, unexplored areas and potential research opportunities.
Clearly distinguish stated gaps from inferred opportunities.
Target approximately 180-250 words.

QUESTION GENERATOR:
Generate 8-10 relevant academic research questions.
Group them into suitable research themes.

Research Material:
${researchText}
`;



  try {
    const response = await fetch("/api/ai/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "AI analysis failed.");
    }

    setAnalysisResult(data.answer);
  } catch (error) {
    setAnalysisError(
      error instanceof Error
        ? error.message
        : "Unable to complete AI analysis."
    );
  } finally {
    setIsAnalyzing(false);
  }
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

                  <button
  type="submit"
  className="studio-primary-button"
  disabled={isAnalyzing}
>
  <Sparkles size={15} />
  {isAnalyzing ? "Analyzing..." : "Generate AI Analysis"}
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

              
{isAnalyzing && (
  <div className="studio-notice" role="status">
    <div className="flex items-center gap-2">
      <span className="animate-spin">
        <Sparkles size={18} />
      </span>
      <strong>Qwen3 is analyzing your research...</strong>
    </div>
    <p className="mt-2 text-xs">
      Please wait. This may take some time on your computer.
    </p>
  </div>
)}

{analysisError && (
  <div
    className="studio-notice"
    role="alert"
    style={{ color: "#dc2626" }}
  >
    <strong>Analysis failed</strong>
    <p className="mt-2">{analysisError}</p>
  </div>
)}

{analysisResult && (
  <div className="mt-5 rounded-xl border border-orange-200 bg-white p-5">
    <div className="flex items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-2">
        <Sparkles size={19} color="#F97316" />
        <strong className="text-sm text-slate-800">
          AI Research Analysis
        </strong>
      </div>

      <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
        Qwen3 4B
      </span>
    </div>

    <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-800">
      {analysisResult}
    </div>

    <div className="mt-5 border-t border-slate-100 pt-4">
      <button
        type="button"
        className="paper-action"
        onClick={() => navigator.clipboard.writeText(analysisResult)}
      >
        Copy analysis
      </button>
    </div>
  </div>
)}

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
