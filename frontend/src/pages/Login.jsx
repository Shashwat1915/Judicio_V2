// src/pages/Login.jsx
import React, { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebaseConfig";
import { useNavigate, Link } from "react-router-dom"; // Added Link
import "../App.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false); // Add loading state
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true); // Start loading
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate("/dashboard");
    } catch (err) {
      setError("Unable to authenticate. Please verify your credentials.");
    } finally {
      setLoading(false); // Stop loading
    }
  };

  return (
    <div className="legal-auth-container">
      {/* Left Side: Brand & Visuals */}
      <div className="legal-brand-panel">
        <div className="brand-content">
          <div className="judicio-logo-large">
            <span className="scale-icon">⚖️</span>
            <h1>Judicio</h1>
          </div>
          <p className="brand-quote">
            "Justice consists not in being neutral between right and wrong, but in finding out the right and upholding it."
          </p>
          <div className="brand-footer">
            <p>&copy; {new Date().getFullYear()} Judicio Legal AI. All rights reserved.</p>
          </div>
        </div>
      </div>

      {/* Right Side: Login Form */}
      <div className="legal-form-panel">
        <div className="form-wrapper">
          <div className="form-header">
            <h2>Login Access</h2>
            <p>Securely log in to your AI Legal Advisor.</p>
          </div>

          <form onSubmit={handleLogin} className="legal-form">
            <div className="input-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="legal-input"
              />
            </div>

            <div className="input-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="legal-input"
              />
            </div>

            <div className="form-actions">
              <div className="remember-me">
                <input type="checkbox" id="remember" />
                <label htmlFor="remember">Remember me</label>
              </div>
              <a href="/forgot-password" className="forgot-link">Forgot Password?</a>
            </div>

            {error && <div className="legal-error-banner">{error}</div>}

            <button type="submit" className="legal-button" disabled={loading}>
              {loading ? "Authenticating..." : "Access Dashboard"}
            </button>
          </form>

          <p className="auth-footer-text">
            New to Judicio? <Link to="/signup" className="gold-link">Create a Counsel Account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}