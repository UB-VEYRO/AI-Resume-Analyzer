
import { useMemo, useState, useEffect } from "react";
import {
  BriefcaseBusiness,
  Search,
  Target,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Sparkles,
  ChevronDown,
  FileText,
  Filter,
} from "lucide-react";

function JobRecommendations({
  resumes = [],
  loading = false,
  error = "",
}) {
  const completedResumes = useMemo(
    () => resumes.filter((resume) => resume.status === "completed"),
    [resumes]
  );

  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [search, setSearch] = useState("");
  const [minimumMatch, setMinimumMatch] = useState("0");
  const [sortBy, setSortBy] = useState("highest");

  // Select the latest completed resume by default
  useEffect(() => {
    if (completedResumes.length > 0) {
      const exists = completedResumes.some(
        (resume) =>
          (resume.resume_id || resume.id) === selectedResumeId
      );

      if (!exists) {
        setSelectedResumeId(
          completedResumes[0].resume_id ||
          completedResumes[0].id
        );
      }
    } else {
      setSelectedResumeId("");
    }
  }, [completedResumes, selectedResumeId]);

  const selectedResume = completedResumes.find(
    (resume) =>
      (resume.resume_id || resume.id) === selectedResumeId
  );

  const allJobs = selectedResume?.job_recommendations || [];

  const normalizedJobs = allJobs.map((job) => ({
    ...job,
    match_percentage: Number(
      job.match_percentage ??
      job.recommendation_score ??
      job.match_score ??
      0
    ),
    matched_skills: job.matched_skills || [],
    missing_skills: job.missing_skills || [],
  }));

  // Search, filter and sort recommendations
  const filteredJobs = useMemo(() => {
    let result = normalizedJobs.filter((job) => {
      const query = search.toLowerCase().trim();

      const matchesSearch =
        !query ||
        (job.job_title || "").toLowerCase().includes(query) ||
        (job.company || "").toLowerCase().includes(query);

      const matchesScore =
        job.match_percentage >= Number(minimumMatch);

      return matchesSearch && matchesScore;
    });

    result = [...result].sort((a, b) => {
      if (sortBy === "highest") {
        return b.match_percentage - a.match_percentage;
      }

      if (sortBy === "lowest") {
        return a.match_percentage - b.match_percentage;
      }

      return (a.job_title || "").localeCompare(
        b.job_title || ""
      );
    });

    return result;
  }, [normalizedJobs, search, minimumMatch, sortBy]);

  const getMatchClass = (score) => {
    if (score >= 70) return "recommendation-high";
    if (score >= 40) return "recommendation-medium";
    return "recommendation-low";
  };

  const averageMatch =
    normalizedJobs.length > 0
      ? normalizedJobs.reduce(
          (total, job) => total + job.match_percentage,
          0
        ) / normalizedJobs.length
      : 0;

  const highestMatch =
    normalizedJobs.length > 0
      ? Math.max(
          ...normalizedJobs.map((job) => job.match_percentage)
        )
      : 0;

  return (
    <div className="page-container recommendations-page">
      {/* Heading */}
      <section className="welcome-section">
        <div>
          <div className="eyebrow">
            <Sparkles size={15} />
            AI CAREER INTELLIGENCE
          </div>

          <h1>Job Recommendations</h1>

          <p>
            Discover career opportunities matched to your resume skills.
          </p>
        </div>
      </section>

      {/* Loading */}
      {loading && (
        <div className="panel recommendation-empty">
          <p>Loading your resume recommendations...</p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="recommendation-error">
          <AlertCircle size={19} />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Resume selector */}
          <section className="panel recommendation-selector">
            <div className="recommendation-selector-heading">
              <div className="heading-icon">
                <FileText size={21} />
              </div>

              <div>
                <h2>Select your resume</h2>
                <p>
                  Recommendations are calculated from your selected resume.
                </p>
              </div>
            </div>

            {completedResumes.length > 0 ? (
              <div className="recommendation-select-wrap">
                <select
                  value={selectedResumeId}
                  onChange={(event) =>
                    setSelectedResumeId(event.target.value)
                  }
                >
                  {completedResumes.map((resume) => (
                    <option
                      key={resume.resume_id || resume.id}
                      value={resume.resume_id || resume.id}
                    >
                      {resume.file_name}
                    </option>
                  ))}
                </select>

                <ChevronDown size={18} />
              </div>
            ) : (
              <div className="recommendation-empty">
                <FileText size={28} />
                <h3>No completed resumes found</h3>
                <p>
                  Upload and analyze a resume to receive job recommendations.
                </p>
              </div>
            )}
          </section>

          {selectedResume && (
            <>
              {/* Statistics */}
              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon blue">
                    <BriefcaseBusiness />
                  </div>
                  <span>Recommended jobs</span>
                  <h2>{normalizedJobs.length}</h2>
                  <small>Based on selected resume</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">
                    <Target />
                  </div>
                  <span>Highest match</span>
                  <h2>{highestMatch.toFixed(1)}%</h2>
                  <small>Best matching opportunity</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon purple">
                    <TrendingUp />
                  </div>
                  <span>Average match</span>
                  <h2>{averageMatch.toFixed(1)}%</h2>
                  <small>Across recommended jobs</small>
                </div>
              </section>

              {/* Search and filters */}
              <section className="panel recommendation-toolbar">
                <div className="recommendation-search">
                  <Search size={19} />

                  <input
                    type="text"
                    placeholder="Search job title or company..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>

                <div className="recommendation-filter">
                  <Filter size={17} />

                  <select
                    value={minimumMatch}
                    onChange={(event) =>
                      setMinimumMatch(event.target.value)
                    }
                  >
                    <option value="0">All match scores</option>
                    <option value="40">40% and above</option>
                    <option value="60">60% and above</option>
                    <option value="70">70% and above</option>
                    <option value="80">80% and above</option>
                  </select>
                </div>

                <div className="recommendation-filter">
                  <select
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value)}
                  >
                    <option value="highest">Highest match</option>
                    <option value="lowest">Lowest match</option>
                    <option value="alphabetical">Job title A-Z</option>
                  </select>
                </div>
              </section>

              {/* Job cards */}
              <section className="recommendation-results">
                <div className="recommendation-results-heading">
                  <div>
                    <span className="section-tag">YOUR OPPORTUNITIES</span>
                    <h2>Matched jobs</h2>
                  </div>

                  <span className="recommendation-count">
                    {filteredJobs.length} results
                  </span>
                </div>

                {filteredJobs.length > 0 ? (
                  <div className="recommendation-job-grid">
                    {filteredJobs.map((job, index) => (
                      <article
                        className="panel recommendation-job-card"
                        key={job.analysis_id || job.job_id || index}
                      >
                        <div className="recommendation-job-header">
                          <div className="recommendation-job-icon">
                            <BriefcaseBusiness size={22} />
                          </div>

                          <span
                            className={`recommendation-score ${getMatchClass(
                              job.match_percentage
                            )}`}
                          >
                            {job.match_percentage.toFixed(1)}% match
                          </span>
                        </div>

                        <h3>{job.job_title || "Untitled position"}</h3>

                        <p className="recommendation-company">
                          {job.company || "Company not specified"}
                        </p>

                        <div className="recommendation-progress">
                          <div
                            className={`recommendation-progress-fill ${getMatchClass(
                              job.match_percentage
                            )}`}
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(0, job.match_percentage)
                              )}%`,
                            }}
                          />
                        </div>

                        <div className="recommendation-skills">
                          <h4>
                            <CheckCircle2 size={15} />
                            Matched skills ({job.matched_skills.length})
                          </h4>

                          {job.matched_skills.length > 0 ? (
                            <div className="recommendation-skill-list">
                              {job.matched_skills.map((skill, i) => (
                                <span key={`${skill}-${i}`}>
                                  {skill}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p>No matched skills recorded.</p>
                          )}
                        </div>

                        <div className="recommendation-skills missing">
                          <h4>
                            <AlertCircle size={15} />
                            Skills to improve ({job.missing_skills.length})
                          </h4>

                          {job.missing_skills.length > 0 ? (
                            <div className="recommendation-skill-list">
                              {job.missing_skills.map((skill, i) => (
                                <span key={`${skill}-${i}`}>
                                  {skill}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p>No missing skills recorded.</p>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="panel recommendation-empty">
                    <Search size={30} />
                    <h3>No matching jobs found</h3>
                    <p>
                      Try changing your search or match percentage filter.
                    </p>
                  </div>
                )}
              </section>

              <p className="recommendation-disclaimer">
                Match percentages are estimates based on the resume analysis
                system. They do not guarantee an interview or job offer.
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}

export default JobRecommendations;
