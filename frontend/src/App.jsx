
import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error("Session error:", error);

      if (mounted) {
        setSession(data?.session ?? null);
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return <div className="auth-loading">Loading ResumeAI...</div>;
  }

  if (!session) {
    return <AuthPage />;
  }

  return (
    <Dashboard
      user={session.user}
      onLogout={() => supabase.auth.signOut()}
    />
  );
}

export default App;
