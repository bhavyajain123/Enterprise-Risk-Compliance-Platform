import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { loginWithFirebase } from "../services/firebaseAuthService";
import { organizationService } from "../services/organizationService";
import { Link } from "react-router-dom";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");


const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();

  try {
    setLoading(true);
    setError("");

    const result = await loginWithFirebase(email, password);

    localStorage.setItem("ercp_user", JSON.stringify(result.user));

    const organizations = await organizationService.list();

    if (organizations.length > 0) {
      localStorage.setItem(
        "ercp_organization_id",
        organizations[0]._id
      );

      navigate("/", { replace: true });
    } else {
      setError(
        "No organization found. Please contact your administrator."
      );
    }
  } catch (err) {
    setError(
      err instanceof Error ? err.message : "Unable to sign in"
    );
  } finally {
    setLoading(false);
  }
};


  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0b1020",
        padding: "24px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          padding: "36px",
          borderRadius: "14px",
          border: "1px solid #26334c",
          background: "#111a2c",
          color: "#f1f5f9",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "30px" }}>
          <div
            style={{
              width: "52px",
              height: "52px",
              margin: "0 auto 14px",
              borderRadius: "12px",
              background: "#7065f0",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ShieldCheck size={28} color="white" />
          </div>

          <h1 style={{ fontSize: "24px", margin: "0 0 7px" }}>
            Welcome back
          </h1>

          <p style={{ color: "#91a0bd", fontSize: "13px", margin: 0 }}>
            Sign in to ERCIP Intelligence Platform
          </p>
        </div>

        <form onSubmit={handleLogin}>
          <label
            style={{
              display: "block",
              fontSize: "13px",
              marginBottom: "8px",
            }}
          >
            Email address
          </label>

          <div style={{ position: "relative", marginBottom: "20px" }}>
            <Mail
              size={17}
              style={{
                position: "absolute",
                left: "13px",
                top: "13px",
                color: "#91a0bd",
              }}
            />

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              autoComplete="username"
              style={inputStyle}
            />
          </div>

          <label
            style={{
              display: "block",
              fontSize: "13px",
              marginBottom: "8px",
            }}
          >
            Password
          </label>

          <div style={{ position: "relative", marginBottom: "20px" }}>
            <Lock
              size={17}
              style={{
                position: "absolute",
                left: "13px",
                top: "13px",
                color: "#91a0bd",
              }}
            />

            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
              style={{ ...inputStyle, paddingRight: "42px" }}
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: "absolute",
                right: "12px",
                top: "11px",
                border: "none",
                background: "transparent",
                color: "#91a0bd",
                cursor: "pointer",
              }}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>

          {error && (
            <div
              style={{
                padding: "11px",
                marginBottom: "16px",
                borderRadius: "7px",
                background: "#3b1722",
                color: "#ff8585",
                fontSize: "12px",
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "13px",
              border: "none",
              borderRadius: "8px",
              background: loading ? "#55518f" : "#7065f0",
              color: "white",
              fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer",
              marginTop: "8px",
            }}
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p
  style={{
    textAlign: "center",
    color: "#91a0bd",
    fontSize: "13px",
    marginTop: "22px",
  }}
>
  Don't have an account?{" "}
  <Link to="/register" style={{ color: "#a99fff" }}>
    Create account
  </Link>
</p>

        <p
          style={{
            textAlign: "center",
            color: "#71819f",
            fontSize: "11px",
            marginTop: "25px",
          }}
        >
          © 2026 ERCIP Intelligence Platform
        </p>

      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px 40px",
  borderRadius: "7px",
  border: "1px solid #33415d",
  background: "#18243a",
  color: "#f1f5f9",
  outline: "none",
  fontSize: "13px",
};