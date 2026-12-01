
import { useState } from "react";
import {
  FileText,
  CalendarDays,
  BriefcaseBusiness,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
  X,
  Sparkles,
  TrendingUp,
  Award,
  Download,
  LoaderCircle,
  Trash2,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { downloadResume, deleteResume } from "../services/resumeService";

function MyResumes({
  resumes = [],
  loading = false,
  error = "",
}) {
  const [selectedResume, setSelectedResume] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deletedResumeIds, setDeletedResumeIds] = useState([]);

  const visibleResumes = resumes.filter(
    (resume) => !deletedResumeIds.includes(resume.resume_id || resume.id)
  );

  const getStatusIcon = (status) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 size={15} />;
      case "processing":
        return <Clock size={15} />;
      case "failed":
        return <AlertCircle size={15} />;
      default:
        return <Clock size={15} />;
    }
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getScore = (job) =>
    Number(
      job.match_percentage ??
      job.recommendation_score ??
      job.match_score ??
      0
    );

  const getScoreClass = (score) => {
    if (score >= 70) return "score-high";
    if (score >= 40) return "score-medium";
    return "score-low";
  };

  const getResumeSummary = (resume) => {
    const jobs = resume?.job_recommendations || [];

    if (!jobs.length) {
      return {
        highestJob: null,
        highestScore: 0,
        averageScore: 0,
        totalJobs: 0,
      };
    }

    const scores = jobs.map(getScore);
    const highestIndex = scores.indexOf(Math.max(...scores));

    return {
      highestJob: jobs[highestIndex],
      highestScore: scores[highestIndex],
      averageScore:
        scores.reduce((total, score) => total + score, 0) /
        scores.length,
      totalJobs: jobs.length,
    };
  };

  // Securely download a resume
  async function handleDownload(resume) {
    const resumeId = resume.resume_id || resume.id;

    if (!resumeId || downloadingId) return;

    try {
      setDownloadError("");
      setDownloadingId(resumeId);

      const { data, error } = await supabase.auth.getSession();

      if (error) throw error;

      const token = data.session?.access_token;

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      await downloadResume(resumeId, token);
    } catch (err) {
      console.error("Resume download error:", err);

      setDownloadError(
        err.response?.data?.error ||
        err.message ||
        "Unable to download resume."
      );
    } finally {
      setDownloadingId(null);
    }
  }

  // Permanently delete a resume after confirmation
  async function handleDelete(resume) {
    const resumeId = resume.resume_id || resume.id;
    if (!resumeId || deletingId) return;

    try {
      setDeleteError("");
      setDeletingId(resumeId);

      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;

      const token = data.session?.access_token;
      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      await deleteResume(resumeId, token);
      setDeletedResumeIds((previous) => [...previous, resumeId]);
      setPendingDelete(null);

      if ((selectedResume?.resume_id || selectedResume?.id) === resumeId) {
        setSelectedResume(null);
      }
    } catch (err) {
      console.error("Resume deletion error:", err);
      setDeleteError(
        err.response?.data?.error || err.message || "Unable to delete resume."
      );
      setPendingDelete(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="page-container resumes-page">

      {/* Page heading */}

      <section className="welcome-section">
        <div>
          <div className="eyebrow">
            <Sparkles size={15} />
            RESUME MANAGEMENT
          </div>

          <h1>My Resumes</h1>

          <p>
            Manage your uploaded resumes and review your AI analysis.
          </p>
        </div>
      </section>

      {/* Statistics */}

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue">
            <FileText />
          </div>
          <span>Total resumes</span>
          <h2>{visibleResumes.length}</h2>
          <small>Your uploaded documents</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <CheckCircle2 />
          </div>
          <span>Completed</span>
          <h2>
            {visibleResumes.filter((r) => r.status === "completed").length}
          </h2>
          <small>Successfully analyzed</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">
            <Clock />
          </div>
          <span>Processing</span>
          <h2>
            {visibleResumes.filter((r) => r.status === "processing").length}
          </h2>
          <small>Awaiting completion</small>
        </div>
      </section>

      {/* Resume history */}

      <section className="panel resume-history-panel">
        <div className="panel-heading">
          <div>
            <span className="section-tag">YOUR DOCUMENTS</span>
            <h2>Resume history</h2>
            <p>Your previously uploaded resumes.</p>
          </div>

          <div className="resume-count">
            <FileText size={16} />
            {visibleResumes.length} files
          </div>
        </div>

        {loading && (
          <div className="resume-empty-state">
            <Clock size={30} />
            <h3>Loading your resumes...</h3>
            <p>Please wait while we retrieve your history.</p>
          </div>
        )}

        {!loading && error && (
          <div className="resume-error">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && visibleResumes.length === 0 && (
          <div className="resume-empty-state">
            <div className="empty-icon">
              <FileText size={32} />
            </div>
            <h3>No resumes found</h3>
            <p>Upload your first resume from the Dashboard.</p>
          </div>
        )}

        {!loading && !error && visibleResumes.length > 0 && (
          <div className="resume-list">
            {visibleResumes.map((resume, index) => {
              const status = resume.status || "unknown";
              const resumeId = resume.resume_id || resume.id;
              const isDownloading = downloadingId === resumeId;

              return (
                <div
                  className="resume-list-item"
                  key={resumeId || index}
                >
                  <div className="resume-file-icon">
                    <FileText size={23} />
                  </div>

                  <div className="resume-file-info">
                    <strong>
                      {resume.file_name || "Untitled resume"}
                    </strong>

                    <span>
                      <CalendarDays size={13} />
                      {formatDate(resume.created_at)}
                    </span>

                    <small>
                      <BriefcaseBusiness size={13} />
                      {resume.total_analyses || 0} job matches
                    </small>
                  </div>

                  <div className={`resume-status-badge ${status}`}>
                    {getStatusIcon(status)}
                    <span>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </span>
                  </div>

                  <div className="resume-actions">
                    <button
                      className="resume-download-button"
                      title="Download original PDF"
                      disabled={status !== "completed" || isDownloading || deletingId === resumeId}
                      onClick={() => handleDownload(resume)}
                    >
                      {isDownloading ? (
                        <LoaderCircle size={17} className="spin-icon" />
                      ) : (
                        <Download size={17} />
                      )}
                      <span>{isDownloading ? "Downloading" : "Download"}</span>
                    </button>

                    <button
                      className="resume-view-button"
                      title="View analysis"
                      disabled={status !== "completed" || deletingId === resumeId}
                      onClick={() => setSelectedResume(resume)}
                    >
                      <Eye size={18} />
                      <span>View</span>
                    </button>

                    <button
                      className="resume-delete-button"
                      title="Delete resume"
                      disabled={status === "processing" || Boolean(deletingId)}
                      onClick={() => { setDeleteError(""); setPendingDelete(resume); }}
                    >
                      {deletingId === resumeId ? (
                        <LoaderCircle size={17} className="spin-icon" />
                      ) : (
                        <Trash2 size={17} />
                      )}
                      <span>{deletingId === resumeId ? "Deleting" : "Delete"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {downloadError && (
          <div className="resume-error" style={{ marginTop: "15px" }}>
            <AlertCircle size={18} />
            <span>{downloadError}</span>
          </div>
        )}

        {deleteError && (
          <div className="resume-error" style={{ marginTop: "15px" }}>
            <AlertCircle size={18} />
            <span>{deleteError}</span>
          </div>
        )}
      </section>

      {/* Delete confirmation dialog */}
      {pendingDelete && (
        <div className="resume-modal-overlay">
          <div className="resume-delete-dialog" onClick={(event) => event.stopPropagation()}>
            <div className="resume-delete-icon"><Trash2 size={26} /></div>
            <h2>Delete this resume?</h2>
            <p>Are you sure you want to permanently delete <strong>{pendingDelete.file_name}</strong>?</p>
            <p className="resume-delete-warning">The uploaded PDF and its associated analysis records will be deleted. This action cannot be undone.</p>
            <div className="resume-delete-dialog-actions">
              <button className="resume-delete-cancel" disabled={Boolean(deletingId)} onClick={() => setPendingDelete(null)}>Cancel</button>
              <button className="resume-delete-confirm" disabled={Boolean(deletingId)} onClick={() => handleDelete(pendingDelete)}>
                {deletingId ? <><LoaderCircle size={16} className="spin-icon" /> Deleting...</> : <><Trash2 size={16} /> Yes, delete</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Analysis modal */}

      {selectedResume && (
        <div
          className="resume-modal-overlay"
          onClick={() => setSelectedResume(null)}
        >
          <div
            className="resume-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="resume-modal-header">
              <div className="resume-modal-title">
                <div className="resume-modal-icon">
                  <FileText size={23} />
                </div>

                <div>
                  <span className="section-tag">
                    AI RESUME ANALYSIS
                  </span>

                  <h2>{selectedResume.file_name}</h2>

                  <p>
                    <CalendarDays size={14} />
                    Uploaded {formatDate(selectedResume.created_at)}
                  </p>
                </div>
              </div>

              <button
                className="resume-modal-close"
                onClick={() => setSelectedResume(null)}
                aria-label="Close analysis"
              >
                <X size={21} />
              </button>
            </div>

            <div className="resume-modal-content">

              {/* Match score summary */}

              {(() => {
                const summary = getResumeSummary(selectedResume);

                return (
                  <section className="resume-match-summary">
                    <div className="resume-summary-card featured">
                      <span>Highest match</span>
                      <h2>{summary.highestScore.toFixed(1)}%</h2>
                      <strong>
                        {summary.highestJob?.job_title || "No match"}
                      </strong>
                    </div>

                    <div className="resume-summary-card">
                      <span>Average match</span>
                      <h2>{summary.averageScore.toFixed(1)}%</h2>
                      <small>Across recommended jobs</small>
                    </div>

                    <div className="resume-summary-card">
                      <span>Jobs analyzed</span>
                      <h2>{summary.totalJobs}</h2>
                      <small>Career opportunities</small>
                    </div>
                  </section>
                );
              })()}

              {/* Skills */}

              <section className="resume-modal-section">
                <div className="resume-section-heading">
                  <div className="resume-section-icon skills-icon">
                    <Sparkles size={18} />
                  </div>

                  <div>
                    <h3>Detected skills</h3>
                    <p>Skills identified from your resume</p>
                  </div>
                </div>

                {selectedResume.extracted_skills?.length > 0 ? (
                  <div className="resume-skills-grid">
                    {selectedResume.extracted_skills.map(
                      (item, index) => {
                        const skill =
                          typeof item === "string"
                            ? item
                            : item.skill;

                        return (
                          <span
                            className="resume-skill-badge"
                            key={`${skill}-${index}`}
                          >
                            <CheckCircle2 size={14} />
                            {skill}
                          </span>
                        );
                      }
                    )}
                  </div>
                ) : (
                  <p className="resume-no-data">
                    No extracted skills available.
                  </p>
                )}
              </section>

              {/* Job recommendations */}

              <section className="resume-modal-section">
                <div className="resume-section-heading">
                  <div className="resume-section-icon jobs-icon">
                    <BriefcaseBusiness size={18} />
                  </div>

                  <div>
                    <h3>Job recommendations</h3>
                    <p>
                      Career opportunities matched to your skills
                    </p>
                  </div>
                </div>

                {selectedResume.job_recommendations?.length > 0 ? (
                  <div className="resume-jobs-list">
                    {selectedResume.job_recommendations.map(
                      (job, index) => {
                        const score = getScore(job);

                        return (
                          <div
                            className="resume-job-card"
                            key={job.job_id || index}
                          >
                            <div className="resume-job-icon">
                              <BriefcaseBusiness size={19} />
                            </div>

                            <div className="resume-job-details">
                              <strong>{job.job_title}</strong>
                              <span>{job.company}</span>

                              <div className="resume-score-track">
                                <div
                                  className={`resume-score-fill ${getScoreClass(score)}`}
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      Math.max(0, score)
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>

                            <div
                              className={`resume-job-score ${getScoreClass(score)}`}
                            >
                              <TrendingUp size={14} />
                              {score.toFixed(1)}%
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                ) : (
                  <p className="resume-no-data">
                    No job recommendations available.
                  </p>
                )}
              </section>

              <div className="resume-analysis-footer">
                <Award size={17} />
                <span>Analysis completed successfully</span>
              </div>

              <p className="resume-analysis-id">
                Resume ID: {selectedResume.resume_id || selectedResume.id}
              </p>
            </div>

            <div className="resume-modal-footer">
              <button
                className="resume-modal-done"
                onClick={() => setSelectedResume(null)}
              >
                Close analysis
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyResumes;
