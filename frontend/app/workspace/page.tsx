
"use client";

import { useEffect, useMemo, useState, FormEvent } from "react";
import Link from "next/link";
import {
  Atom, Search, LayoutDashboard, Compass, Library, Sparkles,
  Network, GitCompareArrows, FlaskConical, Users, Settings,
  Plus, FolderKanban, CheckCircle2, Clock3, Trash2, UserPlus,
  Activity, ArrowUpRight, X, RefreshCw, GitBranch,
  GitPullRequest, Star, Bug, CalendarDays, Beaker, FileText,
  AlertCircle, TrendingUp
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import styles from "./page.module.css";

// TYPES

type Member = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
};

type Project = {
  id: string;
  name: string;
  topic: string;
  status: string;
  progress: number;
  members: string[];
};

type Task = {
  id: string;
  title: string;
  project: string;
  assignee: string;
  done: boolean;
  dueDate?: string;
  priority?: string;
};

type WeeklyUpdate = {
  id: string;
  weekOf: string;
  author: string;
  summary: string;
  blockers: string;
  nextSteps: string;
  createdAt: string;
};

type Experiment = {
  id: string;
  title: string;
  hypothesis: string;
  method: string;
  outcome: string;
  status: string;
  createdAt: string;
};

type GitHubData = {
  repository: {
    full_name: string;
    description: string | null;
    html_url: string;
    stargazers_count: number;
    forks_count: number;
    open_issues_count: number;
    watchers_count: number;
    default_branch: string;
    language: string | null;
  };
  branches: { name: string }[];
  commits: {
    sha: string;
    message: string;
    author: string;
    date: string;
    url: string;
  }[];
  contributors: {
    login: string;
    contributions: number;
    avatar_url: string;
    html_url: string;
  }[];
  pullRequests: {
    number: number;
    title: string;
    state: string;
    html_url: string;
    user: string;
    merged_at: string | null;
    created_at: string;
  }[];
  fetchedAt: string;
};

// STORAGE

const KEY = "research-pilot-workspace-v1";

const starterMembers: Member[] = [
  {
    id: "m1",
    name: "Sourav",
    email: "Project owner",
    role: "Owner",
    status: "Active",
  },
  {
    id: "m2",
    name: "Sakib",
    email: "Team researcher",
    role: "Researcher",
    status: "Active",
  },
  {
    id: "m3",
    name: "Nawaj",
    email: "Team researcher",
    role: "Researcher",
    status: "Active",
  },
];

const starterProjects: Project[] = [
  {
    id: "p1",
    name: "Research Pilot Development",
    topic: "Academic research platform",
    status: "In progress",
    progress: 65,
    members: ["m1", "m2", "m3"],
  },
  {
    id: "p2",
    name: "Research Feasibility Lab",
    topic: "Research planning and assessment",
    status: "Planning",
    progress: 20,
    members: ["m1", "m2"],
  },
  {
    id: "p3",
    name: "Interactive Citation Network",
    topic: "Citation mapping and visualization",
    status: "Planning",
    progress: 15,
    members: ["m1", "m3"],
  },
];

const starterTasks: Task[] = [
  {
    id: "t1",
    title: "Review workspace requirements",
    project: "p1",
    assignee: "m1",
    done: true,
    priority: "High",
  },
  {
    id: "t2",
    title: "Plan feasibility assessment",
    project: "p2",
    assignee: "m2",
    done: false,
    priority: "Medium",
  },
  {
    id: "t3",
    title: "Define citation network structure",
    project: "p3",
    assignee: "m3",
    done: false,
    priority: "High",
  },
];

const navigation = [
  { label: "Overview", icon: LayoutDashboard, href: "/" },
  { label: "Discover", icon: Compass, href: "/discover" },
  { label: "My Library", icon: Library, href: "/library" },
  { label: "AI Research Studio", icon: Sparkles, href: "/assistant" },
  {
    label: "Interactive Citation Network Visualization",
    icon: Network,
    href: "/citations",
  },
  {
    label: "Compare Papers",
    icon: GitCompareArrows,
    href: "/compare",
  },
  {
    label: "Feasibility Lab",
    icon: FlaskConical,
    href: "/feasibility",
  },
  { label: "Team", icon: Users, href: "/workspace" },
];

const workspaceTabs = [
  { id: "dashboard", label: "Team Dashboard", icon: LayoutDashboard },
  { id: "tasks", label: "Task Management", icon: CheckCircle2 },
  { id: "updates", label: "Weekly Updates", icon: FileText },
  { id: "experiments", label: "Experiments & Testing", icon: Beaker },
  { id: "github", label: "GitHub Analytics", icon: GitBranch },
];

// MAIN PAGE

export default function WorkspacePage() {
  const { user, loading, isGuest } = useAuth();

  const [members, setMembers] = useState<Member[]>(starterMembers);
  const [projects, setProjects] = useState<Project[]>(starterProjects);
  const [tasks, setTasks] = useState<Task[]>(starterTasks);
  const [weeklyUpdates, setWeeklyUpdates] = useState<WeeklyUpdate[]>([]);
  const [experiments, setExperiments] = useState<Experiment[]>([]);

  const [tab, setTab] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState("");
  const [notice, setNotice] = useState("");
  const [hydrated, setHydrated] = useState(false);

  // PROJECT FORM

  const [projectName, setProjectName] = useState("");
  const [projectTopic, setProjectTopic] = useState("");

  // TASK FORM

  const [taskName, setTaskName] = useState("");
  const [taskProject, setTaskProject] = useState("p1");
  const [taskMember, setTaskMember] = useState("m1");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskPriority, setTaskPriority] = useState("Medium");

  // MEMBER FORM

  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState("Researcher");

  // WEEKLY UPDATE FORM

  const [weekOf, setWeekOf] = useState("");
  const [updateSummary, setUpdateSummary] = useState("");
  const [updateBlockers, setUpdateBlockers] = useState("");
  const [updateNextSteps, setUpdateNextSteps] = useState("");

  // EXPERIMENT FORM

  const [experimentTitle, setExperimentTitle] = useState("");
  const [experimentHypothesis, setExperimentHypothesis] = useState("");
  const [experimentMethod, setExperimentMethod] = useState("");
  const [experimentOutcome, setExperimentOutcome] = useState("");
  const [experimentStatus, setExperimentStatus] = useState("Planned");

  // GITHUB ANALYTICS

  const [githubData, setGithubData] = useState<GitHubData | null>(null);
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubError, setGithubError] = useState("");

  const displayName = isGuest
    ? "Guest Researcher"
    : user?.displayName ||
      user?.email?.split("@")[0] ||
      "Researcher";

  // LOAD SAVED WORKSPACE

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);

      if (saved) {
        const data = JSON.parse(saved);

        if (Array.isArray(data.members)) setMembers(data.members);
        if (Array.isArray(data.projects)) setProjects(data.projects);
        if (Array.isArray(data.tasks)) setTasks(data.tasks);

        if (Array.isArray(data.weeklyUpdates)) {
          setWeeklyUpdates(data.weeklyUpdates);
        }

        if (Array.isArray(data.experiments)) {
          setExperiments(data.experiments);
        }
      }
    } catch (error) {
      console.error("Workspace loading failed:", error);
      setNotice("Could not load saved workspace data.");
    } finally {
      setHydrated(true);
    }
  }, []);

  // SAVE WORKSPACE

  useEffect(() => {
    if (!hydrated) return;

    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({
          members,
          projects,
          tasks,
          weeklyUpdates,
          experiments,
        })
      );
    } catch (error) {
      console.error("Workspace saving failed:", error);
      setNotice("Could not save workspace data.");
    }
  }, [
    members,
    projects,
    tasks,
    weeklyUpdates,
    experiments,
    hydrated,
  ]);

  // GITHUB DATA FETCH

  async function loadGithubAnalytics() {
    setGithubLoading(true);
    setGithubError("");

    try {
      const response = await fetch("/api/github/analytics", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "GitHub request failed.");
      }

      setGithubData(data);
    } catch (error) {
      setGithubError(
        error instanceof Error
          ? error.message
          : "Unable to load GitHub analytics."
      );
    } finally {
      setGithubLoading(false);
    }
  }

  useEffect(() => {
    if (tab === "github" && !githubData && !githubLoading) {
      loadGithubAnalytics();
    }
    // Load when the GitHub tab is first opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  // FILTERING

  const filteredProjects = useMemo(() => {
    return projects.filter((project) =>
      `${project.name} ${project.topic}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [projects, search]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const member = members.find(
        (item) => item.id === task.assignee
      );

      const project = projects.find(
        (item) => item.id === task.project
      );

      return `${task.title} ${member?.name || ""} ${project?.name || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());
    });
  }, [tasks, members, projects, search]);

  // DASHBOARD STATISTICS

  const completedTasks = tasks.filter((task) => task.done).length;

  const activeProjects = projects.filter(
    (project) => project.status === "In progress"
  ).length;

  const pendingTasks = tasks.filter((task) => !task.done).length;

  const completionRate = tasks.length
    ? Math.round((completedTasks / tasks.length) * 100)
    : 0;

  // CREATE PROJECT

  function createProject(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!projectName.trim()) return;

    const project: Project = {
      id: `p${Date.now()}`,
      name: projectName.trim(),
      topic: projectTopic.trim() || "General research",
      status: "Planning",
      progress: 0,
      members: members.length ? [members[0].id] : [],
    };

    setProjects((old) => [project, ...old]);

    setProjectName("");
    setProjectTopic("");
    setModal("");

    setNotice("Research project created.");
  }

  // CREATE TASK

  function createTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!taskName.trim()) return;

    const task: Task = {
      id: `t${Date.now()}`,
      title: taskName.trim(),
      project: taskProject,
      assignee: taskMember,
      done: false,
      dueDate: taskDueDate,
      priority: taskPriority,
    };

    setTasks((old) => [task, ...old]);

    setTaskName("");
    setTaskDueDate("");
    setTaskPriority("Medium");
    setModal("");

    setNotice("Task successfully added.");
  }

  // ADD MEMBER

  function addMember(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!memberName.trim() || !memberEmail.trim()) return;

    const member: Member = {
      id: `m${Date.now()}`,
      name: memberName.trim(),
      email: memberEmail.trim(),
      role: memberRole,
      status: "Invited",
    };

    setMembers((old) => [...old, member]);

    setMemberName("");
    setMemberEmail("");
    setMemberRole("Researcher");
    setModal("");

    setNotice(
      "Member added as an invitation record. No email was sent."
    );
  }

  // TOGGLE TASK

  function toggleTask(id: string) {
    setTasks((old) =>
      old.map((task) => {
        if (task.id !== id) return task;

        const updated = { ...task, done: !task.done };

        return updated;
      })
    );
  }

  // DELETE PROJECT

  function deleteProject(id: string) {
    if (!window.confirm("Delete this project and its tasks?")) {
      return;
    }

    setProjects((old) =>
      old.filter((project) => project.id !== id)
    );

    setTasks((old) =>
      old.filter((task) => task.project !== id)
    );

    setNotice("Project deleted.");
  }

  // CREATE WEEKLY UPDATE

  function createWeeklyUpdate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!weekOf || !updateSummary.trim()) return;

    const update: WeeklyUpdate = {
      id: `w${Date.now()}`,
      weekOf,
      author: displayName,
      summary: updateSummary.trim(),
      blockers: updateBlockers.trim(),
      nextSteps: updateNextSteps.trim(),
      createdAt: new Date().toISOString(),
    };

    setWeeklyUpdates((old) => [update, ...old]);

    setWeekOf("");
    setUpdateSummary("");
    setUpdateBlockers("");
    setUpdateNextSteps("");

    setNotice("Weekly update published.");
  }

  // DELETE WEEKLY UPDATE

  function deleteWeeklyUpdate(id: string) {
    if (!window.confirm("Delete this weekly update?")) return;

    setWeeklyUpdates((old) =>
      old.filter((item) => item.id !== id)
    );
  }

  // CREATE EXPERIMENT

  function createExperiment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!experimentTitle.trim()) return;

    const experiment: Experiment = {
      id: `e${Date.now()}`,
      title: experimentTitle.trim(),
      hypothesis: experimentHypothesis.trim(),
      method: experimentMethod.trim(),
      outcome: experimentOutcome.trim(),
      status: experimentStatus,
      createdAt: new Date().toISOString(),
    };

    setExperiments((old) => [experiment, ...old]);

    setExperimentTitle("");
    setExperimentHypothesis("");
    setExperimentMethod("");
    setExperimentOutcome("");
    setExperimentStatus("Planned");

    setNotice("Experiment added successfully.");
  }

  // UPDATE EXPERIMENT STATUS

  function updateExperimentStatus(id: string, status: string) {
    setExperiments((old) =>
      old.map((item) =>
        item.id === id ? { ...item, status } : item
      )
    );
  }

  // DELETE EXPERIMENT

  function deleteExperiment(id: string) {
    if (!window.confirm("Delete this experiment?")) return;

    setExperiments((old) =>
      old.filter((item) => item.id !== id)
    );
  }

  // DATE FORMAT

  function formatDate(date: string) {
    if (!date) return "Not specified";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  if (loading) {
    return (
      <main className={styles.loading}>
        Loading workspace...
      </main>
    );
  }

  return (
    <main>
      {/* TOP HEADER */}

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
            placeholder="Search team projects and tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="top-actions">
          <span className={styles.userName}>
            {displayName}
          </span>
        </div>
      </header>

      {/* MAIN NAVIGATION */}

      <nav className="navbar">
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${
                item.href === "/workspace" ? "active" : ""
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

      <div className={`page-container ${styles.workspace}`}>

        {/* HERO */}

        <section className={styles.hero}>
          <div>
            <div className="eyebrow">
              <Users size={15} />
              RESEARCH COLLABORATION
            </div>

            <h1>Team Workspace</h1>

            <p>
              Coordinate research activities, manage team
              responsibilities, track experiments and monitor
              development progress.
            </p>
          </div>

          <div className={styles.heroActions}>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setModal("member")}
            >
              <UserPlus size={15} />
              Add member
            </button>

            <button
              type="button"
              className="primary-button"
              onClick={() => setModal("project")}
            >
              <Plus size={16} />
              New project
            </button>
          </div>
        </section>

        {/* NOTICE */}

        <div className={styles.notice}>
          <Activity size={15} />

          Workspace records are currently stored in this browser.
          GitHub analytics are retrieved from your configured repository.
          Shared team synchronization is not connected yet.
        </div>

        {notice && (
          <div className={styles.feedback}>
            {notice}

            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* WORKSPACE NAVIGATION */}

        <div className={styles.featureTabs}>
          {workspaceTabs.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                className={
                  tab === item.id
                    ? styles.featureTabActive
                    : styles.featureTab
                }
                onClick={() => setTab(item.id)}
              >
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* ================================= */}
        {/* 1. TEAM DASHBOARD */}
        {/* ================================= */}

        {tab === "dashboard" && (
          <>
            <section className={styles.stats}>
              <article className="card">
                <span>TEAM MEMBERS</span>
                <strong>{members.length}</strong>
                <small>Workspace members</small>
              </article>

              <article className="card">
                <span>RESEARCH PROJECTS</span>
                <strong>{projects.length}</strong>
                <small>Organized projects</small>
              </article>

              <article className="card">
                <span>PENDING TASKS</span>
                <strong>{pendingTasks}</strong>
                <small>Tasks awaiting completion</small>
              </article>

              <article className="card">
                <span>COMPLETION RATE</span>
                <strong>{completionRate}%</strong>
                <small>
                  {completedTasks} of {tasks.length} completed
                </small>
              </article>
            </section>

            <div className={styles.columns}>

              {/* PROJECTS */}

              <section className="card">
                <div className={styles.sectionHead}>
                  <div>
                    <span>PROJECT OVERVIEW</span>
                    <h2>Research projects</h2>
                  </div>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setModal("project")}
                  >
                    <Plus size={14} />
                    New project
                  </button>
                </div>

                {filteredProjects.map((project) => (
                  <ProjectRow
                    key={project.id}
                    project={project}
                    onDelete={deleteProject}
                  />
                ))}

                {!filteredProjects.length && (
                  <p className={styles.empty}>
                    No matching projects.
                  </p>
                )}
              </section>

              {/* TEAM ACTIVITY */}

              <section className="card">
                <div className={styles.sectionHead}>
                  <div>
                    <span>TEAM OVERVIEW</span>
                    <h2>Team members</h2>
                  </div>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setModal("member")}
                  >
                    <UserPlus size={14} />
                    Add member
                  </button>
                </div>

                {members.map((member) => (
                  <div
                    className={styles.memberRow}
                    key={member.id}
                  >
                    <div className={styles.memberAvatar}>
                      {member.name.slice(0, 2).toUpperCase()}
                    </div>

                    <div className={styles.memberInfo}>
                      <strong>{member.name}</strong>
                      <small>
                        {member.role} · {member.email}
                      </small>
                    </div>

                    <span className={styles.statusPill}>
                      {member.status}
                    </span>
                  </div>
                ))}
              </section>
            </div>

            {/* RECENT TASKS */}

            <section className="card">
              <div className={styles.sectionHead}>
                <div>
                  <span>TEAM EXECUTION</span>
                  <h2>Recent tasks</h2>
                </div>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setTab("tasks")}
                >
                  View all
                  <ArrowUpRight size={14} />
                </button>
              </div>

              {tasks.slice(0, 5).map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  members={members}
                  projects={projects}
                  onToggle={toggleTask}
                  formatDate={formatDate}
                />
              ))}
            </section>
          </>
        )}

        {/* ================================= */}
        {/* 2. TASK MANAGEMENT */}
        {/* ================================= */}

        {tab === "tasks" && (
          <section className="card">

            <div className={styles.sectionHead}>
              <div>
                <span>WORK MANAGEMENT</span>
                <h2>Tasks and responsibilities</h2>
              </div>

              <button
                type="button"
                className="primary-button"
                onClick={() => setModal("task")}
              >
                <Plus size={15} />
                Create task
              </button>
            </div>

            <div className={styles.taskSummary}>
              <span>
                Total: <strong>{tasks.length}</strong>
              </span>

              <span>
                Completed: <strong>{completedTasks}</strong>
              </span>

              <span>
                Pending: <strong>{pendingTasks}</strong>
              </span>
            </div>

            {filteredTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                members={members}
                projects={projects}
                onToggle={toggleTask}
                formatDate={formatDate}
              />
            ))}

            {!filteredTasks.length && (
              <p className={styles.empty}>
                No tasks found. Create your first task.
              </p>
            )}
          </section>
        )}

        {/* ================================= */}
        {/* 3. WEEKLY UPDATES */}
        {/* ================================= */}

        {tab === "updates" && (
          <div className={styles.featureLayout}>

            <section className="card">
              <div className={styles.sectionHead}>
                <div>
                  <span>TEAM REPORTING</span>
                  <h2>Submit weekly update</h2>
                </div>

                <CalendarDays size={21} />
              </div>

              <form
                className={styles.featureForm}
                onSubmit={createWeeklyUpdate}
              >
                <label>
                  Week starting

                  <input
                    type="date"
                    required
                    value={weekOf}
                    onChange={(e) => setWeekOf(e.target.value)}
                  />
                </label>

                <label>
                  Work completed / weekly summary

                  <textarea
                    required
                    rows={4}
                    value={updateSummary}
                    onChange={(e) => setUpdateSummary(e.target.value)}
                    placeholder="Describe the work completed this week..."
                  />
                </label>

                <label>
                  Challenges and blockers

                  <textarea
                    rows={3}
                    value={updateBlockers}
                    onChange={(e) => setUpdateBlockers(e.target.value)}
                    placeholder="Mention any challenges..."
                  />
                </label>

                <label>
                  Next week's priorities

                  <textarea
                    rows={3}
                    value={updateNextSteps}
                    onChange={(e) => setUpdateNextSteps(e.target.value)}
                    placeholder="What will the team work on next?"
                  />
                </label>

                <button
                  type="submit"
                  className="primary-button"
                >
                  <Plus size={15} />
                  Publish weekly update
                </button>
              </form>
            </section>

            <section className="card">
              <div className={styles.sectionHead}>
                <div>
                  <span>TEAM REPORTS</span>
                  <h2>Previous updates</h2>
                </div>

                <FileText size={21} />
              </div>

              {weeklyUpdates.map((update) => (
                <article
                  className={styles.updateCard}
                  key={update.id}
                >
                  <div className={styles.updateHeader}>
                    <div>
                      <strong>
                        Week of {formatDate(update.weekOf)}
                      </strong>

                      <small>
                        Submitted by {update.author}
                      </small>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteWeeklyUpdate(update.id)}
                      aria-label="Delete weekly update"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <h4>Completed work</h4>
                  <p>{update.summary}</p>

                  {update.blockers && (
                    <>
                      <h4>Challenges</h4>
                      <p>{update.blockers}</p>
                    </>
                  )}

                  {update.nextSteps && (
                    <>
                      <h4>Next priorities</h4>
                      <p>{update.nextSteps}</p>
                    </>
                  )}
                </article>
              ))}

              {!weeklyUpdates.length && (
                <p className={styles.empty}>
                  No weekly updates yet.
                </p>
              )}
            </section>
          </div>
        )}

        {/* ================================= */}
        {/* 4. EXPERIMENTS AND TESTING */}
        {/* ================================= */}

        {tab === "experiments" && (
          <div className={styles.featureLayout}>

            <section className="card">
              <div className={styles.sectionHead}>
                <div>
                  <span>RESEARCH VALIDATION</span>
                  <h2>Create experiment</h2>
                </div>

                <Beaker size={21} />
              </div>

              <form
                className={styles.featureForm}
                onSubmit={createExperiment}
              >
                <label>
                  Experiment title

                  <input
                    required
                    value={experimentTitle}
                    onChange={(e) => setExperimentTitle(e.target.value)}
                    placeholder="Enter experiment name"
                  />
                </label>

                <label>
                  Hypothesis

                  <textarea
                    rows={3}
                    value={experimentHypothesis}
                    onChange={(e) =>
                      setExperimentHypothesis(e.target.value)
                    }
                    placeholder="What do you expect to happen?"
                  />
                </label>

                <label>
                  Method / testing procedure

                  <textarea
                    rows={3}
                    value={experimentMethod}
                    onChange={(e) =>
                      setExperimentMethod(e.target.value)
                    }
                    placeholder="Describe the experiment methodology..."
                  />
                </label>

                <label>
                  Initial findings / outcome

                  <textarea
                    rows={3}
                    value={experimentOutcome}
                    onChange={(e) =>
                      setExperimentOutcome(e.target.value)
                    }
                    placeholder="Record findings when available..."
                  />
                </label>

                <label>
                  Experiment status

                  <select
                    value={experimentStatus}
                    onChange={(e) =>
                      setExperimentStatus(e.target.value)
                    }
                  >
                    <option>Planned</option>
                    <option>Running</option>
                    <option>Completed</option>
                    <option>On hold</option>
                  </select>
                </label>

                <button
                  type="submit"
                  className="primary-button"
                >
                  <Plus size={15} />
                  Add experiment
                </button>
              </form>
            </section>

            <section className="card">
              <div className={styles.sectionHead}>
                <div>
                  <span>RESEARCH TRACKING</span>
                  <h2>Experiments</h2>
                </div>

                <FlaskConical size={21} />
              </div>

              {experiments.map((experiment) => (
                <article
                  className={styles.experimentCard}
                  key={experiment.id}
                >
                  <div className={styles.updateHeader}>
                    <strong>{experiment.title}</strong>

                    <button
                      type="button"
                      onClick={() => deleteExperiment(experiment.id)}
                      aria-label="Delete experiment"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  {experiment.hypothesis && (
                    <>
                      <h4>Hypothesis</h4>
                      <p>{experiment.hypothesis}</p>
                    </>
                  )}

                  {experiment.method && (
                    <>
                      <h4>Method</h4>
                      <p>{experiment.method}</p>
                    </>
                  )}

                  {experiment.outcome && (
                    <>
                      <h4>Findings</h4>
                      <p>{experiment.outcome}</p>
                    </>
                  )}

                  <div className={styles.experimentFooter}>
                    <select
                      value={experiment.status}
                      onChange={(e) =>
                        updateExperimentStatus(
                          experiment.id,
                          e.target.value
                        )
                      }
                      aria-label="Experiment status"
                    >
                      <option>Planned</option>
                      <option>Running</option>
                      <option>Completed</option>
                      <option>On hold</option>
                    </select>

                    <small>
                      Created {formatDate(experiment.createdAt)}
                    </small>
                  </div>
                </article>
              ))}

              {!experiments.length && (
                <p className={styles.empty}>
                  No experiments recorded yet.
                </p>
              )}
            </section>
          </div>
        )}

        {/* ================================= */}
        {/* 5. GITHUB ANALYTICS */}
        {/* ================================= */}

        {tab === "github" && (
          <section className="card">

            <div className={styles.sectionHead}>
              <div>
                <span>DEVELOPMENT MONITORING</span>
                <h2>Automated GitHub Analytics</h2>

                <p className={styles.githubSubtitle}>
                  Repository activity, commits, branches,
                  pull requests and contributor statistics.
                </p>
              </div>

              <button
                type="button"
                className="secondary-button"
                onClick={loadGithubAnalytics}
                disabled={githubLoading}
              >
                <RefreshCw
                  size={15}
                  className={githubLoading ? styles.spinning : ""}
                />
                Refresh
              </button>
            </div>

            {githubLoading && !githubData && (
              <div className={styles.githubMessage}>
                <RefreshCw size={22} />
                <p>Fetching repository analytics...</p>
              </div>
            )}

            {githubError && (
              <div className={styles.githubError}>
                <AlertCircle size={19} />
                <span>{githubError}</span>
              </div>
            )}

            {githubData && (
              <>
                {/* REPOSITORY INFORMATION */}

                <div className={styles.repositoryHeader}>
                  <div className={styles.repositoryIcon}>
                    <GitBranch size={28} />
                  </div>

                  <div>
                    <a
                      href={githubData.repository.html_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {githubData.repository.full_name}
                      <ArrowUpRight size={14} />
                    </a>

                    <p>
                      {githubData.repository.description ||
                        "No repository description available."}
                    </p>

                    <small>
                      Last synchronized:{" "}
                      {formatDate(githubData.fetchedAt)}
                    </small>
                  </div>
                </div>

                {/* GITHUB STATISTICS */}

                <div className={styles.githubStats}>
                  <GithubStat
                    icon={<Star size={19} />}
                    label="Stars"
                    value={githubData.repository.stargazers_count}
                  />

                  <GithubStat
                    icon={<GitBranch size={19} />}
                    label="Branches"
                    value={githubData.branches.length}
                  />

                  <GithubStat
                    icon={<GitPullRequest size={19} />}
                    label="Pull Requests"
                    value={githubData.pullRequests.length}
                  />

                  <GithubStat
                    icon={<Bug size={19} />}
                    label="Open Issues"
                    value={githubData.repository.open_issues_count}
                  />

                  <GithubStat
                    icon={<TrendingUp size={19} />}
                    label="Forks"
                    value={githubData.repository.forks_count}
                  />
                </div>

                {/* BRANCHES */}

                <div className={styles.githubSection}>
                  <div className={styles.sectionHead}>
                    <h3>
                      <GitBranch size={17} />
                      Repository branches
                    </h3>
                  </div>

                  <div className={styles.branchList}>
                    {githubData.branches.map((branch) => (
                      <span key={branch.name}>
                        <GitBranch size={13} />
                        {branch.name}
                      </span>
                    ))}
                  </div>

                  {!githubData.branches.length && (
                    <p>No branches found.</p>
                  )}
                </div>

                {/* RECENT COMMITS */}

                <div className={styles.githubSection}>
                  <div className={styles.sectionHead}>
                    <h3>
                      <Activity size={17} />
                      Recent commits
                    </h3>
                  </div>

                  {githubData.commits.map((commit) => (
                    <a
                      key={commit.sha}
                      href={commit.url}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.commitRow}
                    >
                      <div>
                        <strong>{commit.message}</strong>
                        <small>
                          {commit.author} · {formatDate(commit.date)}
                        </small>
                      </div>

                      <code>
                        {commit.sha.slice(0, 7)}
                      </code>
                    </a>
                  ))}

                  {!githubData.commits.length && (
                    <p>No commits found.</p>
                  )}
                </div>

                {/* PULL REQUESTS */}

                <div className={styles.githubSection}>
                  <div className={styles.sectionHead}>
                    <h3>
                      <GitPullRequest size={17} />
                      Recent pull requests
                    </h3>
                  </div>

                  {githubData.pullRequests.map((pr) => (
                    <a
                      key={pr.number}
                      href={pr.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.commitRow}
                    >
                      <div>
                        <strong>
                          #{pr.number} {pr.title}
                        </strong>

                        <small>
                          {pr.user} ·{" "}
                          {pr.merged_at
                            ? "Merged"
                            : pr.state}
                        </small>
                      </div>

                      <span className={styles.statusPill}>
                        {pr.merged_at ? "Merged" : pr.state}
                      </span>
                    </a>
                  ))}

                  {!githubData.pullRequests.length && (
                    <p>No pull requests found.</p>
                  )}
                </div>

                {/* CONTRIBUTORS */}

                <div className={styles.githubSection}>
                  <div className={styles.sectionHead}>
                    <h3>
                      <Users size={17} />
                      Repository contributors
                    </h3>
                  </div>

                  {githubData.contributors.map((contributor) => (
                    <a
                      key={contributor.login}
                      href={contributor.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.contributorRow}
                    >
                      <img
                        src={contributor.avatar_url}
                        alt={contributor.login}
                      />

                      <strong>{contributor.login}</strong>

                      <span>
                        {contributor.contributions} contributions
                      </span>
                    </a>
                  ))}

                  {!githubData.contributors.length && (
                    <p>No contributors found.</p>
                  )}
                </div>
              </>
            )}

            {!githubLoading && !githubData && !githubError && (
              <div className={styles.githubMessage}>
                <GitBranch size={25} />
                <p>Open GitHub Analytics to retrieve repository data.</p>
              </div>
            )}
          </section>
        )}

      </div>

      {/* ================================= */}
      {/* MODALS */}
      {/* ================================= */}

      {modal && (
        <div
          className={styles.backdrop}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setModal("");
            }
          }}
        >
          <form
            className={styles.modal}
            onSubmit={
              modal === "project"
                ? createProject
                : modal === "task"
                  ? createTask
                  : addMember
            }
          >
            <div className={styles.modalHead}>
              <h2>
                {modal === "project"
                  ? "Create research project"
                  : modal === "task"
                    ? "Create team task"
                    : "Add team member"}
              </h2>

              <button
                type="button"
                onClick={() => setModal("")}
              >
                <X size={18} />
              </button>
            </div>

            {/* PROJECT FORM */}

            {modal === "project" && (
              <>
                <label>
                  Project name

                  <input
                    required
                    value={projectName}
                    onChange={(e) =>
                      setProjectName(e.target.value)
                    }
                    placeholder="Enter project name"
                  />
                </label>

                <label>
                  Research topic

                  <input
                    value={projectTopic}
                    onChange={(e) =>
                      setProjectTopic(e.target.value)
                    }
                    placeholder="Enter research topic"
                  />
                </label>
              </>
            )}

            {/* TASK FORM */}

            {modal === "task" && (
              <>
                <label>
                  Task title

                  <input
                    required
                    value={taskName}
                    onChange={(e) =>
                      setTaskName(e.target.value)
                    }
                    placeholder="Enter task"
                  />
                </label>

                <label>
                  Project

                  <select
                    required
                    value={taskProject}
                    onChange={(e) =>
                      setTaskProject(e.target.value)
                    }
                  >
                    {projects.map((project) => (
                      <option
                        key={project.id}
                        value={project.id}
                      >
                        {project.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Assign to

                  <select
                    required
                    value={taskMember}
                    onChange={(e) =>
                      setTaskMember(e.target.value)
                    }
                  >
                    {members.map((member) => (
                      <option
                        key={member.id}
                        value={member.id}
                      >
                        {member.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Due date

                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) =>
                      setTaskDueDate(e.target.value)
                    }
                  />
                </label>

                <label>
                  Priority

                  <select
                    value={taskPriority}
                    onChange={(e) =>
                      setTaskPriority(e.target.value)
                    }
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                    <option>Urgent</option>
                  </select>
                </label>
              </>
            )}

            {/* MEMBER FORM */}

            {modal === "member" && (
              <>
                <label>
                  Member name

                  <input
                    required
                    value={memberName}
                    onChange={(e) =>
                      setMemberName(e.target.value)
                    }
                    placeholder="Full name"
                  />
                </label>

                <label>
                  Email address

                  <input
                    required
                    type="email"
                    value={memberEmail}
                    onChange={(e) =>
                      setMemberEmail(e.target.value)
                    }
                    placeholder="name@example.com"
                  />
                </label>

                <label>
                  Role

                  <select
                    value={memberRole}
                    onChange={(e) =>
                      setMemberRole(e.target.value)
                    }
                  >
                    <option>Researcher</option>
                    <option>Editor</option>
                    <option>Viewer</option>
                    <option>Administrator</option>
                  </select>
                </label>
              </>
            )}

            <div className={styles.modalActions}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setModal("")}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
              >
                {modal === "project"
                  ? "Create project"
                  : modal === "task"
                    ? "Add task"
                    : "Add member"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

// =================================
// REUSABLE COMPONENTS
// =================================

function ProjectRow({
  project,
  onDelete,
}: {
  project: Project;
  onDelete: (id: string) => void;
}) {
  return (
    <article className={styles.projectRow}>
      <div className={styles.projectIcon}>
        <FolderKanban size={19} />
      </div>

      <div className={styles.projectInfo}>
        <strong>{project.name}</strong>
        <small>{project.topic}</small>

        <div className={styles.progress}>
          <span
            style={{
              width: `${project.progress}%`,
            }}
          />
        </div>

        <small>
          {project.progress}% complete · {project.status}
        </small>
      </div>

      <span className={styles.projectCount}>
        {project.members.length} members
      </span>

      <button
        type="button"
        className={styles.deleteButton}
        onClick={() => onDelete(project.id)}
        aria-label="Delete project"
      >
        <Trash2 size={15} />
      </button>
    </article>
  );
}

function TaskRow({
  task,
  members,
  projects,
  onToggle,
  formatDate,
}: {
  task: Task;
  members: Member[];
  projects: Project[];
  onToggle: (id: string) => void;
  formatDate: (date: string) => string;
}) {
  const member = members.find(
    (item) => item.id === task.assignee
  );

  const project = projects.find(
    (item) => item.id === task.project
  );

  return (
    <article className={styles.taskRow}>
      <button
        type="button"
        className={`${styles.taskCheck} ${
          task.done ? styles.checked : ""
        }`}
        onClick={() => onToggle(task.id)}
        aria-label="Toggle task completion"
      >
        {task.done && <CheckCircle2 size={16} />}
      </button>

      <div className={styles.taskInfo}>
        <strong className={task.done ? styles.done : ""}>
          {task.title}
        </strong>

        <small>
          {project?.name || "Project"} ·{" "}
          {member?.name || "Unassigned"}
        </small>

        <div className={styles.taskMetadata}>
          {task.priority && (
            <span className={styles.priorityTag}>
              {task.priority} priority
            </span>
          )}

          {task.dueDate && (
            <span>
              <CalendarDays size={12} />
              {formatDate(task.dueDate)}
            </span>
          )}
        </div>
      </div>

      <span
        className={
          task.done
            ? styles.completedStatus
            : styles.pendingStatus
        }
      >
        {task.done ? "Completed" : "Pending"}
      </span>

      <Clock3
        size={14}
        className={styles.taskClock}
      />
    </article>
  );
}

function GithubStat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <article className={styles.githubStat}>
      <div>{icon}</div>
      <strong>{value.toLocaleString()}</strong>
      <small>{label}</small>
    </article>
  );
}
