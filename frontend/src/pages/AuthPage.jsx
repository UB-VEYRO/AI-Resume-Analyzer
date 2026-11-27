
import { useState } from "react";
import { supabase } from "../lib/supabase";
import {
  Sparkles,
  Mail,
  Lock,
  UserRound,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";

export default function AuthPage() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      if (mode === "register") {
        if (password.length < 8) {
          throw new Error("Password must contain at least 8 characters.");
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: window.location.origin,
          },
        });

        if (error) throw error;

        if (data.session) {
          setMessage("Registration successful! Opening your dashboard...");
        } else {
          setMessage("Registration successful! Check your email to verify your account.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <div className="auth-logo"><Sparkles size={25} /></div>
        <div>
          <h2>ResumeAI</h2>
          <span>CAREER INTELLIGENCE</span>
        </div>
      </div>

      <div className="auth-layout">
        <section className="auth-intro">
          <div className="auth-badge">
            <Sparkles size={14} /> AI-POWERED CAREER PLATFORM
          </div>

          <h1>
            Your skills.<br />
            Your future.<br />
            <span>Your next opportunity.</span>
          </h1>

          <p>
            Analyze your resume, discover your strengths,
            and find career opportunities that match your skills.
          </p>

          <div className="auth-features">
            <div><span>01</span> Intelligent resume analysis</div>
            <div><span>02</span> Personalized job matching</div>
            <div><span>03</span> Career growth insights</div>
          </div>
        </section>

        <section className="auth-card">
          <div className="auth-card-heading">
            <span className="section-tag">
              {mode === "login" ? "WELCOME BACK" : "GET STARTED"}
            </span>
            <h2>{mode === "login" ? "Sign in to ResumeAI" : "Create your account"}</h2>
            <p>
              {mode === "login"
                ? "Enter your details to access your dashboard."
                : "Create an account to start your career journey."}
            </p>
          </div>

          <div className="auth-tabs">
            <button
              className={mode === "login" ? "selected" : ""}
              onClick={() => {
                setMode("login");
                setError("");
                setMessage("");
              }}
              type="button"
            >
              Login
            </button>

            <button
              className={mode === "register" ? "selected" : ""}
              onClick={() => {
                setMode("register");
                setError("");
                setMessage("");
              }}
              type="button"
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {mode === "register" && (
              <label className="auth-field">
                <span>Full name</span>
                <div className="auth-input">
                  <UserRound size={18} />
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    autoComplete="name"
                  />
                </div>
              </label>
            )}

            <label className="auth-field">
              <span>Email address</span>
              <div className="auth-input">
                <Mail size={18} />
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </label>

            <label className="auth-field">
              <span>Password</span>
              <div className="auth-input">
                <Lock size={18} />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {error && <div className="auth-error">{error}</div>}
            {message && <div className="auth-success">{message}</div>}

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in"
                  : "Create account"}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="auth-switch">
            {mode === "login" ? "Don't have an account?" : "Already registered?"}
            <button
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
                setMessage("");
              }}
              type="button"
            >
              {mode === "login" ? "Create account" : "Sign in"}
            </button>
          </p>

          <div className="auth-security">
            <Lock size={13} /> Secured by Supabase Authentication
          </div>
        </section>
      </div>

      <footer className="auth-footer">
        © 2026 ResumeAI · AI-Powered Career Intelligence
      </footer>
    </div>
  );
}
