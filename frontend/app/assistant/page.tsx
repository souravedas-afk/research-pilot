
"use client";

import { useEffect, useState } from "react";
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

type LibraryPaper = {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  abstract: string;
  doi: string | null;
  url: string;
  journal: string;
  pdfUrl?: string | null;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};
type ExtractedDocument = {
  fileName: string;
  fileType: string;
  text: string;
  characterCount: number;
  pageCount: number | null;
  pagesRead: number | null;
  truncated: boolean;
};

export default function AssistantPage() {
  const [selectedTool, setSelectedTool] = useState("summary");
  const [researchText, setResearchText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [extractedDocument, setExtractedDocument] =
  useState<ExtractedDocument | null>(null);

const [isExtracting, setIsExtracting] = useState(false);
  const [notice, setNotice] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
const [analysisResult, setAnalysisResult] = useState("");
const [analysisError, setAnalysisError] = useState("");

const [libraryPapers, setLibraryPapers] = useState<LibraryPaper[]>([]);
const [selectedPaperId, setSelectedPaperId] = useState("");

const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
const [chatInput, setChatInput] = useState("");
const [isChatLoading, setIsChatLoading] = useState(false);
const [chatError, setChatError] = useState("");
const [librarySearch, setLibrarySearch] = useState("");


useEffect(() => {
  try {
    const ids: string[] = JSON.parse(
      localStorage.getItem("research-pilot-saved-papers") || "[]"
    );

    const paperData: Record<string, LibraryPaper> = JSON.parse(
      localStorage.getItem("research-pilot-paper-data") || "{}"
    );

    const savedPapers = ids
      .map(id => paperData[id])
      .filter(Boolean);

    setLibraryPapers(savedPapers);
  } catch (error) {
    console.error("Unable to load research library:", error);
    setLibraryPapers([]);
  }
}, []);

const selectedPaper = libraryPapers.find(
  paper => paper.id === selectedPaperId
) || null;

function handleLibraryPaperChange(paperId: string) {
  setSelectedPaperId(paperId);
  setExtractedDocument(null);
setFile(null);
setChatMessages([]);
setChatError("");
  setChatMessages([]);
  setChatError("");

  const paper = libraryPapers.find(item => item.id === paperId);

  if (paper) {
    setResearchText(
      `Title: ${paper.title}\n` +
      `Authors: ${paper.authors.join(", ")}\n` +
      `Year: ${paper.year || "Unavailable"}\n` +
      `Journal: ${paper.journal || "Unavailable"}\n` +
      `Abstract:\n${paper.abstract || "No abstract available."}`
    );

    setFile(null);
  }
}




async function handleChatSubmit(
  e: React.FormEvent<HTMLFormElement>
) {
  e.preventDefault();

  const question = chatInput.trim();

  if (
    !question ||
    (!selectedPaper && !extractedDocument) ||
    isChatLoading ||
    isExtracting
  ) {
    return;
  }

  const userMessage: ChatMessage = {
    role: "user",
    content: question,
  };

  const updatedMessages: ChatMessage[] = [
    ...chatMessages,
    userMessage,
  ].slice(-12);

  setChatMessages(updatedMessages);
  setChatInput("");
  setChatError("");
  setIsChatLoading(true);

  try {
    const response = await fetch("/api/ai/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        paper: extractedDocument ? null : selectedPaper,
        document: extractedDocument || null,
        messages: updatedMessages,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Unable to process your question."
      );
    }

    const assistantMessage: ChatMessage = {
      role: "assistant",
      content: data.answer,
    };

    setChatMessages(current => [
      ...current,
      assistantMessage,
    ].slice(-12));

  } catch (error) {
    setChatError(
      error instanceof Error
        ? error.message
        : "Unable to connect to AI."
    );
  } finally {
    setIsChatLoading(false);
  }
}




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

{/* LIBRARY PAPER SELECTOR */}
<section className="card studio-panel">
  <div className="eyebrow">
    <Library size={15} />
    MY RESEARCH LIBRARY
  </div>

  <h2 className="studio-panel-title mt-3">
    Choose your research paper
  </h2>

  <p className="studio-panel-description">
    Select a saved academic paper to analyze or discuss
    with your AI research assistant.
  </p>

  <input
    type="search"
    value={librarySearch}
    onChange={e => setLibrarySearch(e.target.value)}
    placeholder="Search saved papers by title or author..."
    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm mt-3"
  />

  <select
    value={selectedPaperId}
    onChange={e => handleLibraryPaperChange(e.target.value)}
    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm mt-3 bg-white"
  >
    <option value="">Choose a paper from My Library</option>

    {libraryPapers
      .filter(paper =>
        `${paper.title} ${paper.authors.join(" ")}`
          .toLowerCase()
          .includes(librarySearch.toLowerCase())
      )
      .map(paper => (
        <option key={paper.id} value={paper.id}>
          {paper.title}
          {paper.year ? ` (${paper.year})` : ""}
        </option>
      ))}
  </select>

  {libraryPapers.length === 0 && (
    <p className="mt-3 text-sm text-slate-500">
      Your library is empty. Save some papers from Discover first.
    </p>
  )}

  
{(selectedPaper || extractedDocument) && (
  <div className="mt-5 rounded-xl border border-orange-200 bg-orange-50 p-4">
    <div className="flex items-center gap-2 mb-3">
      <BookOpen size={18} color="#F97316" />
      <strong className="text-sm text-slate-800">
        Selected research source
      </strong>
    </div>

    {selectedPaper ? (
      <>
        <h3 className="font-bold text-base text-slate-900">
          {selectedPaper.title}
        </h3>

        <p className="mt-2 text-xs text-slate-600">
          {selectedPaper.authors.join(", ")}
        </p>

        <p className="mt-2 text-xs text-slate-500">
          {selectedPaper.year || "Year unavailable"}
          {" · "}
          {selectedPaper.journal || "Journal unavailable"}
        </p>

        <span className="inline-block mt-3 rounded-full bg-white px-3 py-1 text-xs text-orange-700">
          {selectedPaper.abstract
            ? "Abstract and metadata available"
            : "Metadata only"}
        </span>
      </>
    ) : extractedDocument ? (
      <>
        <h3 className="font-bold text-base text-slate-900">
          {extractedDocument.fileName}
        </h3>

        <p className="mt-2 text-xs text-slate-600">
          {extractedDocument.fileType} document
          {" · "}
          {extractedDocument.characterCount.toLocaleString()} characters
        </p>

        <span className="inline-block mt-3 rounded-full bg-white px-3 py-1 text-xs text-green-700">
          Document text extracted successfully
        </span>
      </>
    ) : null}
  </div>
)}

</section>

{/* PAPER-BASED AI CHATBOX */}
{(selectedPaper || extractedDocument) && (
  <section className="card studio-panel mt-5">
    <div className="flex items-center justify-between gap-3">
      <div>
        <div className="eyebrow">
          <Sparkles size={15} />
          PAPER AI ASSISTANT
        </div>

        <h2 className="studio-panel-title mt-3">
          Ask anything about this paper
        </h2>

        <p className="studio-panel-description">
          Discuss concepts, methodology, findings and research
          implications with your AI assistant.
        </p>
      </div>

      <BrainCircuit size={28} color="#F97316" />
    </div>

    <div className="mt-5 flex flex-wrap gap-2">
      {[
        "Summarize this paper",
        "Explain its methodology",
        "What are the key findings?",
        "Identify research limitations"
      ].map(question => (
        <button
          key={question}
          type="button"
          disabled={isChatLoading}
          onClick={() => setChatInput(question)}
          className="rounded-full border border-orange-200 px-3 py-2 text-xs text-orange-700 hover:bg-orange-50 disabled:opacity-50"
        >
          {question}
        </button>
      ))}
    </div>

    <div
      className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4 overflow-y-auto"
      style={{ minHeight: 220, maxHeight: 430 }}
    >
      {chatMessages.length === 0 && (
        <div className="text-center py-12">
          <BrainCircuit
            size={35}
            className="mx-auto mb-3 text-orange-400"
          />

          <h3 className="font-semibold text-slate-700">
            Your research conversation starts here
          </h3>

          <p className="text-xs text-slate-500 mt-2">
            Ask a question about the selected research paper.
          </p>
        </div>
      )}

      {chatMessages.map((message, index) => (
        <div
          key={`${index}-${message.role}`}
          className={`flex ${
            message.role === "user"
              ? "justify-end"
              : "justify-start"
          }`}
        >
          <div
            className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-7 whitespace-pre-wrap break-words ${
              message.role === "user"
                ? "bg-orange-500 text-white"
                : "bg-white border border-slate-200 text-slate-800"
            }`}
          >
            {message.content}
          </div>
        </div>
      ))}

      {isChatLoading && (
        <div className="text-sm text-slate-500 animate-pulse">
          Research Pilot AI is thinking...
        </div>
      )}
    </div>

    {chatError && (
      <div className="mt-3 text-sm text-red-600" role="alert">
        {chatError}
      </div>
    )}

    <form onSubmit={handleChatSubmit} className="mt-4">
      <div className="flex gap-2 items-center">
        <input
          value={chatInput}
          onChange={e => setChatInput(e.target.value)}
          placeholder="Ask anything about this paper..."
          className="flex-1 min-w-0 rounded-lg border border-slate-200 px-4 py-3 text-sm"
          disabled={isChatLoading}
        />

        <button
          type="submit"
          disabled={!chatInput.trim() || isChatLoading}
          className="studio-primary-button"
        >
          {isChatLoading ? "Thinking..." : "Send"}
          <ArrowUpRight size={15} />
                </button>
      </div>
    </form>

    <div className="flex justify-between items-center mt-4 gap-3">
      <span className="text-xs text-slate-400">
        Powered by Research Pilot AI · Qwen3
      </span>

      <button
        type="button"
        onClick={() => {
          setChatMessages([]);
          setChatError("");
        }}
        className="text-xs font-semibold text-orange-600"
      >
        Clear conversation
      </button>
    </div>
  </section>
)}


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

              <div>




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
                      : "Select a PDF file (maximum 25 MB)"}
                  </span>

                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    hidden
                    
onChange={async (e) => {
  const input = e.currentTarget;
  const selected = input.files?.[0] || null;

  if (!selected) return;

  if (selected.size > 25 * 1024 * 1024) {
    setFile(null);
    setExtractedDocument(null);
    setNotice("Please select a PDF smaller than 25 MB.");
    input.value = "";
    return;
  }

  if (!selected.name.toLowerCase().endsWith(".pdf")) {
    setNotice("Currently, only PDF files are supported.");
    input.value = "";
    return;
  }

  setFile(selected);
  setSelectedPaperId("");
  setExtractedDocument(null);
  setChatMessages([]);
  setChatInput("");
  setChatError("");

  setNotice("Extracting PDF text...");
  setIsExtracting(true);

  const formData = new FormData();
  formData.append("file", selected);

  try {
    const response = await fetch("/api/ai/extract", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.error || "PDF extraction failed."
      );
    }

    setExtractedDocument({
      fileName: data.fileName,
      fileType: data.fileType,
      text: data.text,
      characterCount: data.characterCount,
      pageCount: data.pageCount,
      pagesRead: data.pagesRead,
      truncated: data.truncated,
    });

    setNotice(
      data.message || "PDF extracted successfully."
    );

  } catch (error) {
    setFile(null);
    setExtractedDocument(null);

    setNotice(
      error instanceof Error
        ? error.message
        : "Unable to extract PDF text."
    );

    input.value = "";

  } finally {
    setIsExtracting(false);
  }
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
