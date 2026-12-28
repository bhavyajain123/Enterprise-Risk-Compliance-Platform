
import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

const centered = {
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 12,
} as const;

export default function ProtectedRoute({
  children,
}: {
  children: ReactNode;
}) {
  const { user, loading, backendUser, serverError } = useAuth();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!loading) {
      setSlow(false);
      return;
    }

    const timer = window.setTimeout(() => setSlow(true), 5000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  if (loading) {
    return (
      <div style={centered} role="status">
        <p>Checking authentication...</p>
        {slow && <p>The server is waking up. This can take about a minute.</p>}
      </div>
    );
  }

  if (serverError) {
    return (
      <div style={centered} role="alert">
        <p>Cannot reach the server right now.</p>
        <button type="button" onClick={() => window.location.reload()}>
          Try again
        </button>
        <Link to="/login">Go to login</Link>
      </div>
    );
  }

  if (!user || !backendUser) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
