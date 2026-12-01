
import {
  LayoutDashboard,
  FileText,
  BriefcaseBusiness,
  UserRound,
  Settings,
  Bell,
  Search,
  Upload,
  ArrowUpRight,
  Sparkles,
  ChevronRight,
  Menu,
  LogOut,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

import {
  uploadResume,
  getResumeHistory,
} from "../services/resumeService";

import MyResumes from "./MyResumes";
import JobRecommendations from "./JobRecommendations";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Resumes", icon: FileText },
  { name: "Job Recommendations", icon: BriefcaseBusiness },
  { name: "Profile", icon: UserRound },
  { name: "Settings", icon: Settings },
];

function Dashboard({ user, onLogout }) {
  const [active, setActive] = useState("Dashboard");
  const [file, setFile] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState(false);

  // Resume history states
  const [resumeHistory, setResumeHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const [resumeStats, setResumeStats] = useState({
    total: 0,
    completed: 0,
    processing: 0,
    failed: 0,
  });

  const displayName =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "User";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  // Load saved resume history
  const loadResumeHistory = useCallback(async () => {
    try {
      setHistoryError("");

      const { data, error } = await supabase.auth.getSession();

      if (error) throw error;

      const token = data.session?.access_token;

      if (!token) {
        setResumeHistory([]);
        setAnalysis(null);

        setResumeStats({
          total: 0,
          completed: 0,
          processing: 0,
          failed: 0,
        });

        return;
      }

      const result = await getResumeHistory(token);
      const resumes = result.resumes || [];

      setResumeHistory(resumes);

      setResumeStats({
        total: result.total_resumes || 0,
        completed: result.completed_resumes || 0,
        processing: result.processing_resumes || 0,
        failed: result.failed_resumes || 0,
      });

      // Restore latest completed analysis
      const latestCompleted = resumes.find(
        (resume) => resume.status === "completed"
      );

      if (latestCompleted) {
        const jobs = (
          latestCompleted.job_recommendations || []
        ).map((job) => ({
          ...job,
          match_percentage: Number(
            job.match_percentage ??
            job.recommendation_score ??
            job.match_score ??
            0
          ),
        }));

        setAnalysis({
          resume_id:
            latestCompleted.resume_id || latestCompleted.id,
          extracted_skills:
            latestCompleted.extracted_skills || [],
          job_recommendations: jobs,
          extracted_text_length:
            latestCompleted.extracted_text_length ?? null,
        });
      } else {
        setAnalysis(null);
      }
    } catch (error) {
      console.error("Resume history loading error:", error);

      setHistoryError(
        error.response?.data?.error ||
        error.message ||
        "Unable to load resume history."
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  // Load history when dashboard opens
  useEffect(() => {
    loadResumeHistory();
  }, [loadResumeHistory, user?.id]);

  // Handle selected PDF
  function handleFile(event) {
    const selected = event.target.files?.[0];

    setUploadError("");
    setUploadSuccess(false);
    setAnalysis(null);

    if (!selected) {
      setFile(null);
      return;
    }

    if (
      selected.type !== "application/pdf" &&
      !selected.name.toLowerCase().endsWith(".pdf")
    ) {
      setUploadError("Please select a PDF file.");
      event.target.value = "";
      setFile(null);
      return;
    }

    if (selected.size > 5 * 1024 * 1024) {
      setUploadError("Maximum file size is 5 MB.");
      event.target.value = "";
      setFile(null);
      return;
    }

    setFile(selected);
  }

  // Upload and analyze resume
  async function handleAnalyze() {
    if (!file || uploading) return;

    setUploading(true);
    setUploadError("");
    setUploadSuccess(false);
    setAnalysis(null);

    try {
      const { data, error } = await supabase.auth.getSession();

      if (error) throw error;

      const token = data.session?.access_token;

      if (!token) {
        throw new Error(
          "Your session has expired. Please sign in again."
        );
      }

      const result = await uploadResume(file, token);

      setAnalysis(result);
      setUploadSuccess(true);
      setFile(null);

      // Refresh history and dashboard statistics
      await loadResumeHistory();
    } catch (error) {
      console.error("Resume upload error:", error);

      if (error.response?.status === 401) {
        setUploadError(
          "Authentication failed. Please sign in again."
        );
      } else if (error.response?.data?.error) {
        setUploadError(error.response.data.error);
      } else if (error.response?.data?.message) {
        setUploadError(error.response.data.message);
      } else if (error.response?.data?.msg) {
        setUploadError(error.response.data.msg);
      } else {
        setUploadError(
          error.message || "Resume analysis failed."
        );
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleLogout() {
    if (onLogout) {
      await onLogout();
    }
  }

  const extractedSkills = analysis?.extracted_skills || [];
  const recommendations = analysis?.job_recommendations || [];

  // Sidebar
  const Sidebar = () => (
    <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
      <div className="brand">
        <div className="brand-icon">
          <Sparkles size={22} />
        </div>

        <div>
          <h2>ResumeAI</h2>
          <span>CAREER INTELLIGENCE</span>
        </div>
      </div>

      <p className="nav-label">WORKSPACE</p>

      <nav>
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={`nav-item ${
                active === item.name ? "active" : ""
              }`}
              onClick={() => {
                setActive(item.name);
                setMobileMenu(false);
              }}
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="help-card">
          <Sparkles size={20} />
          <h3>Career growth starts here</h3>

          <p>
            Understand your skills and discover new opportunities.
          </p>
        </div>

        <div className="user-profile">
          <div className="avatar">{initials}</div>

          <div>
            <strong>{displayName}</strong>
            <span>{user?.email || "Student Account"}</span>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content">
        {/* Top navigation */}

        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            <Menu size={22} />
          </button>

          <div>
            <span className="breadcrumb">Workspace /</span>
            <strong>{active}</strong>
          </div>

          <div className="topbar-right">
            <button className="icon-button">
              <Search size={19} />
            </button>

            <button className="icon-button notification">
              <Bell size={19} />
              <i />
            </button>

            <div className="avatar top-avatar">{initials}</div>

            <button
              className="signout-button"
              onClick={handleLogout}
              title="Sign out"
            >
              <LogOut size={16} />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        <div className="page-container">
          {/* My Resumes page */}

{active === "My Resumes" ? (
  <MyResumes
    resumes={resumeHistory}
    loading={historyLoading}
    error={historyError}
  />
) : active === "Job Recommendations" ? (
  <JobRecommendations
    resumes={resumeHistory}
    loading={historyLoading}
    error={historyError}
  />
) : (
  <>
              {/* Welcome section */}

              <section className="welcome-section">
                <div>
                  <div className="eyebrow">
                    <Sparkles size={15} />
                    AI CAREER INTELLIGENCE
                  </div>

                  <h1>Welcome back, {displayName}! 👋</h1>

                  <p>
                    Let's discover where your skills can take you next.
                  </p>
                </div>

                <div className="date-label">
                  YOUR CAREER WORKSPACE
                </div>
              </section>

              {/* Statistics */}

              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon blue">
                    <FileText />
                  </div>

                  <span>Resumes analyzed</span>

                  <h2>
                    {historyLoading ? "..." : resumeStats.total}
                  </h2>

                  <small>
                    {historyLoading
                      ? "Loading resume history..."
                      : `${resumeStats.completed} completed · ${resumeStats.processing} processing`}
                  </small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon purple">
                    <BriefcaseBusiness />
                  </div>

                  <span>Job opportunities</span>

                  <h2>{recommendations.length || 6}</h2>

                  <small>Available opportunities</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">
                    <Sparkles />
                  </div>

                  <span>Skills detected</span>

                  <h2>{extractedSkills.length}</h2>

                  <small>
                    {analysis
                      ? "Extracted from your resume"
                      : "Awaiting resume analysis"}
                  </small>
                </div>
              </section>

              {/* Main content */}

              <section className="content-grid">
                {/* Upload panel */}

                <div className="panel upload-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="section-tag">GET STARTED</span>

                      <h2>Analyze your resume</h2>

                      <p>
                        Upload your resume and discover your career potential.
                      </p>
                    </div>

                    <div className="heading-icon">
                      <Upload />
                    </div>
                  </div>

                  <label className="upload-area">
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleFile}
                      disabled={uploading}
                      hidden
                    />

                    <div className="upload-icon">
                      <Upload size={26} />
                    </div>

                    <h3>
                      {file
                        ? file.name
                        : "Drop your resume here"}
                    </h3>

                    <p>
                      {file
                        ? `${(file.size / 1024).toFixed(1)} KB selected`
                        : "or click to browse your computer"}
                    </p>

                    <span>PDF FORMAT · MAXIMUM 5 MB</span>
                  </label>

                  <button
                    className="primary-button"
                    disabled={!file || uploading}
                    onClick={handleAnalyze}
                  >
                    {uploading ? (
                      <>
                        <LoaderCircle
                          className="spin-icon"
                          size={18}
                        />
                        Analyzing Resume...
                      </>
                    ) : (
                      <>
                        Analyze Resume
                        <ArrowUpRight size={18} />
                      </>
                    )}
                  </button>

                  {uploadError && (
                    <div className="upload-message error-message">
                      <AlertCircle size={17} />
                      <span>{uploadError}</span>
                    </div>
                  )}

                  {uploadSuccess && (
                    <div className="upload-message success-message">
                      <CheckCircle2 size={17} />
                      <span>Resume analyzed successfully!</span>
                    </div>
                  )}
                </div>

                {/* Job opportunities */}

                <div className="panel opportunities-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="section-tag">EXPLORE</span>

                      <h2>Career opportunities</h2>

                      <p>
                        {analysis
                          ? "Your latest job matching results."
                          : "Explore the jobs available for matching."}
                      </p>
                    </div>
                  </div>

                  {analysis && recommendations.length > 0 ? (
                    recommendations.map((job, index) => (
                      <div
                        className="job-row"
                        key={job.job_id || index}
                      >
                        <div className="job-icon">
                          <BriefcaseBusiness size={18} />
                        </div>

                        <div className="job-info">
                          <strong>{job.job_title}</strong>
                          <span>{job.company}</span>
                        </div>

                        <div className="match-score">
                          {Number(job.match_percentage).toFixed(1)}%
                        </div>
                      </div>
                    ))
                  ) : (
                    [
                      ["Computer Operator", "Digital Services"],
                      ["Junior C/C++ Developer", "Tech Solutions"],
                      ["Junior Java Developer", "Software Innovations"],
                      ["Data Scientist", "XYZ Analytics"],
                      ["Frontend Developer", "Web Solutions"],
                      ["Python Developer", "ABC Technologies"],
                    ].map(([title, company]) => (
                      <div className="job-row" key={title}>
                        <div className="job-icon">
                          <BriefcaseBusiness size={18} />
                        </div>

                        <div className="job-info">
                          <strong>{title}</strong>
                          <span>{company}</span>
                        </div>

                        <ChevronRight
                          size={18}
                          className="job-arrow"
                        />
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* Analysis results */}

              {analysis && (
                <section className="panel analysis-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="section-tag">
                        AI ANALYSIS COMPLETE
                      </span>

                      <h2>Your resume analysis</h2>

                      <p>
                        Your uploaded resume has been processed successfully.
                      </p>
                    </div>

                    <div className="heading-icon">
                      <CheckCircle2 />
                    </div>
                  </div>

                  <div className="analysis-summary">
                    <div>
                      <span>Extracted text length</span>
                      <strong>
                        {analysis.extracted_text_length ?? "N/A"}
                      </strong>
                    </div>

                    <div>
                      <span>Detected skills</span>
                      <strong>{extractedSkills.length}</strong>
                    </div>

                    <div>
                      <span>Matched jobs</span>
                      <strong>{recommendations.length}</strong>
                    </div>
                  </div>

                  <h3>Skills detected</h3>

                  {extractedSkills.length > 0 ? (
                    <div className="skills-list">
                      {extractedSkills.map((item, index) => {
                        const skill =
                          typeof item === "string"
                            ? item
                            : item.skill;

                        return (
                          <span
                            className="skill-tag"
                            key={`${skill}-${index}`}
                          >
                            {skill}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <p>No skills were detected in this resume.</p>
                  )}

                  {recommendations.length === 0 && (
                    <p>No job recommendations were returned.</p>
                  )}

                  {analysis.resume_id && (
                    <p className="resume-id">
                      Resume ID: {analysis.resume_id}
                    </p>
                  )}
                </section>
              )}

              {/* History error */}

              {historyError && (
                <div className="upload-message error-message">
                  <AlertCircle size={17} />
                  <span>{historyError}</span>
                </div>
              )}

              {/* Bottom banner */}

              <section className="bottom-banner">
                <div className="banner-icon">
                  <Sparkles size={24} />
                </div>

                <div>
                  <h3>
                    Your next opportunity begins with your skills.
                  </h3>

                  <p>
                    Analyze your resume to get personalized job recommendations.
                  </p>
                </div>
              </section>

              {/* Footer */}

              <footer>
                <span>
                  © 2026 ResumeAI · AI-Powered Career Intelligence
                </span>

                <span>Built with React & Flask</span>
              </footer>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
