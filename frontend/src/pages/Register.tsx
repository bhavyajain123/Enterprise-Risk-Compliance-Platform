
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User
} from "lucide-react";

import { registerWithFirebase } from "../services/firebaseAuthService";

export default function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      await registerWithFirebase(name, email, password);

      setSuccess(
        "Verification email sent! Please verify your email and then sign in."
      );

      setTimeout(() => navigate("/login"), 2500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Registration failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#0b1020",
      padding: "24px"
    }}>
      <div style={{
        width: "100%",
        maxWidth: "420px",
        padding: "36px",
        borderRadius: "14px",
        border: "1px solid #26334c",
        background: "#111a2c",
        color: "#f1f5f9"
      }}>
        <div style={{ textAlign: "center", marginBottom: "25px" }}>
          <div style={{
            width: "52px",
            height: "52px",
            margin: "0 auto 14px",
            borderRadius: "12px",
            background: "#7065f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}>
            <ShieldCheck size={28} color="white" />
          </div>

          <h1 style={{ fontSize: "24px", margin: "0 0 7px" }}>
            Create account
          </h1>

          <p style={{ color: "#91a0bd", fontSize: "13px" }}>
            Join ERCIP Intelligence Platform
          </p>
        </div>

        <form onSubmit={handleRegister}>
          <label style={labelStyle}>Full name</label>
          <div style={fieldStyle}>
            <User size={17} style={iconStyle} />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              required
              style={inputStyle}
            />
          </div>

          <label style={labelStyle}>Email address</label>
          <div style={fieldStyle}>
            <Mail size={17} style={iconStyle} />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              style={inputStyle}
            />
          </div>

          <label style={labelStyle}>Password</label>
          <div style={fieldStyle}>
            <Lock size={17} style={iconStyle} />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              required
              minLength={8}
              style={{ ...inputStyle, paddingRight: "42px" }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={eyeStyle}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>

          <label style={labelStyle}>Confirm password</label>
          <div style={{ ...fieldStyle, marginBottom: "20px" }}>
            <Lock size={17} style={iconStyle} />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              required
              style={inputStyle}
            />
          </div>

          {error && <div style={messageStyle}>{error}</div>}

          {success && (
            <div style={{
              ...messageStyle,
              background: "#123426",
              color: "#86efac"
            }}>
              {success}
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
              cursor: loading ? "not-allowed" : "pointer"
            }}
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p style={{
          textAlign: "center",
          color: "#91a0bd",
          fontSize: "13px",
          marginTop: "22px"
        }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "#a99fff" }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "13px",
  marginBottom: "8px"
};

const fieldStyle: React.CSSProperties = {
  position: "relative",
  marginBottom: "18px"
};

const iconStyle: React.CSSProperties = {
  position: "absolute",
  left: "13px",
  top: "13px",
  color: "#91a0bd"
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px 40px",
  borderRadius: "7px",
  border: "1px solid #33415d",
  background: "#18243a",
  color: "#f1f5f9",
  outline: "none",
  fontSize: "13px"
};

const eyeStyle: React.CSSProperties = {
  position: "absolute",
  right: "12px",
  top: "11px",
  border: "none",
  background: "transparent",
  color: "#91a0bd",
  cursor: "pointer"
};

const messageStyle: React.CSSProperties = {
  padding: "11px",
  marginBottom: "16px",
  borderRadius: "7px",
  background: "#3b1722",
  color: "#ff8585",
  fontSize: "12px"
};
