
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
  LogOut
} from "lucide-react";

import { useState } from "react";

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

  function handleFile(event) {
    const selected = event.target.files?.[0];

    if (!selected) return;

    if (selected.type !== "application/pdf") {
      alert("Please select a PDF file.");
      event.target.value = "";
      return;
    }

    if (selected.size > 5 * 1024 * 1024) {
      alert("Maximum file size is 5 MB.");
      event.target.value = "";
      return;
    }

    setFile(selected);
  }

  async function handleLogout() {
    if (onLogout) {
      await onLogout();
    }
  }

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

          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon blue">
                <FileText />
              </div>
              <span>Resumes analyzed</span>
              <h2>0</h2>
              <small>Upload your first resume</small>
            </div>

            <div className="stat-card">
              <div className="stat-icon purple">
                <BriefcaseBusiness />
              </div>
              <span>Job opportunities</span>
              <h2>6</h2>
              <small>Available in our demo database</small>
            </div>

            <div className="stat-card">
              <div className="stat-icon green">
                <Sparkles />
              </div>
              <span>Skills detected</span>
              <h2>0</h2>
              <small>Awaiting resume analysis</small>
            </div>
          </section>

          <section className="content-grid">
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
                  hidden
                />

                <div className="upload-icon">
                  <Upload size={26} />
                </div>

                <h3>
                  {file ? file.name : "Drop your resume here"}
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
                disabled={!file}
                onClick={() =>
                  alert("Next step: connect resume upload to Flask API.")
                }
              >
                Analyze Resume
                <ArrowUpRight size={18} />
              </button>
            </div>

            <div className="panel opportunities-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-tag">EXPLORE</span>
                  <h2>Career opportunities</h2>
                  <p>
                    Explore the jobs available for matching.
                  </p>
                </div>
              </div>

              {[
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
              ))}
            </div>
          </section>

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

          <footer>
            <span>
              © 2026 ResumeAI · AI-Powered Career Intelligence
            </span>
            <span>Built with React & Flask</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
