// src/pages/Signup.jsx
import React, { useState } from "react";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth } from "../firebaseConfig";
import { Link, useNavigate } from "react-router-dom";
import "../App.css"; // Ensure CSS is imported

export default function Signup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Student");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (password.length < 6) {
        throw new Error("Password must be at least 6 characters.");
      }

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Set displayName = role (Student/Lawyer)
      await updateProfile(user, { displayName: role });

      console.log("User created successfully:", user.email);
      navigate("/dashboard");

    } catch (err) {
      console.error("Signup error:", err.message);
      // Clean up Firebase error messages for the UI
      const errorMessage = err.message.replace("Firebase: ", "").replace("Error ", "");
      setError(errorMessage);
    } finally {
      setLoading(false);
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
            "The law is reason, free from passion."
            <br />
            <span style={{ fontSize: "0.9rem", fontStyle: "normal", opacity: 0.7 }}>— Aristotle</span>
          </p>
          <div className="brand-footer">
            <p>&copy; {new Date().getFullYear()} Judicio Legal AI. All rights reserved.</p>
          </div>
        </div>
      </div>

      {/* Right Side: Registration Form */}
      <div className="legal-form-panel">
        <div className="form-wrapper">
          <div className="form-header">
            <h2>New Account</h2>
            <p>Join Judicio to access AI-powered legal analytics.</p>
          </div>

          <form onSubmit={handleSignup} className="legal-form">
            
            <div className="input-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="legal-input"
                placeholder="name@firm.com"
              />
            </div>

            <div className="input-group">
              <label htmlFor="password">Set Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="legal-input"
                placeholder="Min. 6 characters"
              />
            </div>

            <div className="input-group">
              <label htmlFor="role">Professional Designation</label>
              <div className="select-wrapper">
                <select 
                  id="role"
                  value={role} 
                  onChange={(e) => setRole(e.target.value)} 
                  className="legal-input legal-select"
                >
                  <option value="Student">Law Student</option>
                  <option value="Lawyer">Practicing Attorney</option>
                  <option value="Paralegal">Paralegal / Clerk</option>
                </select>
              </div>
            </div>

            {error && <div className="legal-error-banner">{error}</div>}

            <button type="submit" className="legal-button" disabled={loading}>
              {loading ? "Registering..." : "Confirm Registration"}
            </button>
          </form>

          <p className="auth-footer-text">
            Already have an account? <Link to="/login" className="gold-link">Access Dashboard</Link>
          </p>
        </div>
      </div>
    </div>
  );
}