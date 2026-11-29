import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import GoogleSignInButton from "../components/GoogleSignInButton";
import {
  GraduationCap,
  Building2,
  Lock,
  Mail,
  ShieldCheck,
  ArrowRight,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  X,
  Sparkles,
  RefreshCw,
} from "lucide-react";

export default function Login() {
  const {
    loginWithCredentials,
    FACULTY_ACCOUNTS,
    requestPasswordReset,
    verifyResetOtp,
    resetPassword,
  } = useAuth();
  const navigate = useNavigate();

  // Primary Login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("credentials"); // 'credentials' | 'google'

  // Forgot Password modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1 = Email, 2 = OTP + New Password, 3 = Success
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [targetFaculty, setTargetFaculty] = useState(null);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter both your Faculty Email and Password.");
      return;
    }

    setLoading(true);
    try {
      const result = await loginWithCredentials(email, password);
      if (!result.success) {
        setError(result.error || "Invalid ID or Password. Access denied.");
        setLoading(false);
        return;
      }

      // Success! Redirect to Portal
      navigate("/", { replace: true });
    } catch {
      setError("Network or server connection failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function openForgotModal() {
    const currentEmail = (email || "").trim().toLowerCase();
    setForgotEmail(currentEmail);
    const matched = FACULTY_ACCOUNTS.find(
      (f) => f.email.toLowerCase() === currentEmail
    );
    setTargetFaculty(matched || null);
    setForgotStep(1);
    setForgotOtp("");
    setGeneratedOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setForgotError("");
    setShowForgotModal(true);
  }

  function closeForgotModal() {
    setShowForgotModal(false);
    setForgotError("");
    setForgotStep(1);
  }

  async function handleRequestOtp(e) {
    if (e) e.preventDefault();
    setForgotError("");

    const cleanEmail = (forgotEmail || "").trim().toLowerCase();
    if (!cleanEmail) {
      setForgotError("Please enter your faculty institutional email address.");
      return;
    }

    setForgotLoading(true);
    try {
      const res = await requestPasswordReset(cleanEmail);
      if (!res.success) {
        setForgotError(res.error || "Failed to generate recovery code.");
        setForgotLoading(false);
        return;
      }

      setGeneratedOtp(res.otp || "");
      setForgotOtp(res.otp || ""); // Pre-populate for fluid demo experience
      setTargetFaculty(
        res.faculty ||
          FACULTY_ACCOUNTS.find((f) => f.email.toLowerCase() === cleanEmail) ||
          null
      );
      setForgotStep(2);
    } catch {
      setForgotError("Failed to initiate password reset. Please try again.");
    } finally {
      setForgotLoading(false);
    }
  }

  async function handleResetSubmit(e) {
    e.preventDefault();
    setForgotError("");

    if (!forgotOtp.trim()) {
      setForgotError("Please enter the 6-digit verification code.");
      return;
    }

    if (!newPassword.trim()) {
      setForgotError("Please enter a new password.");
      return;
    }

    if (newPassword.trim().length < 6) {
      setForgotError("Password must be at least 6 characters in length.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setForgotError("Passwords do not match. Please re-enter.");
      return;
    }

    setForgotLoading(true);
    try {
      // 1. Verify OTP
      const otpRes = await verifyResetOtp(forgotEmail, forgotOtp);
      if (!otpRes.success) {
        setForgotError(otpRes.error || "Invalid verification code.");
        setForgotLoading(false);
        return;
      }

      // 2. Perform independent password update
      const updateRes = await resetPassword(forgotEmail, forgotOtp, newPassword);
      if (!updateRes.success) {
        setForgotError(updateRes.error || "Failed to update password.");
        setForgotLoading(false);
        return;
      }

      // 3. Move to success view
      setForgotStep(3);
    } catch {
      setForgotError("An unexpected error occurred during password update.");
    } finally {
      setForgotLoading(false);
    }
  }

  function handleCompleteAndLogin() {
    setEmail(forgotEmail);
    setPassword("");
    setShowForgotModal(false);
    setError("");
  }

  return (
    <div className="login-container">
      <div className="login-card panel">
        <div className="login-header">
          <div className="login-badge-icon">
            <GraduationCap size={32} />
          </div>
          <h2>Faculty Portal Authentication</h2>
          <p className="lede">
            Dharmsinh Desai University · Department of Information Technology
          </p>
          <p className="text-xs muted" style={{ marginTop: "4px" }}>
            Faculty Leave Arrangement & Smart Notification System
          </p>
        </div>

        <div className="login-tabs">
          <button
            type="button"
            className={`tab-btn ${tab === "credentials" ? "active" : ""}`}
            onClick={() => setTab("credentials")}
          >
            Faculty Credentials Login
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === "google" ? "active" : ""}`}
            onClick={() => setTab("google")}
          >
            Google Workspace Login
          </button>
        </div>

        {tab === "credentials" && (
          <div className="login-tab-content">
            <form onSubmit={handleLogin} className="credentials-form">
              {error && (
                <div
                  className="alert-box error"
                  style={{ padding: "0.65rem 0.85rem", fontSize: "0.84rem" }}
                >
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label htmlFor="facultyEmail">
                  <Mail size={14} style={{ display: "inline", marginRight: "5px" }} />
                  Faculty Institutional Email (ID)
                </label>
                <input
                  id="facultyEmail"
                  type="email"
                  placeholder="e.g. sandeep.suthar@ddu.ac.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>

              <div>
                <div className="flex-between-label">
                  <label htmlFor="facultyPassword" style={{ margin: 0 }}>
                    <Lock size={14} style={{ display: "inline", marginRight: "5px" }} />
                    Password
                  </label>
                  <button
                    type="button"
                    className="forgot-link-btn"
                    onClick={openForgotModal}
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  id="facultyPassword"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>

              <button
                type="submit"
                className="button primary full-width lg"
                style={{ marginTop: "0.4rem" }}
                disabled={loading}
              >
                {loading ? "Authenticating..." : "Sign In to Faculty Desk"}{" "}
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        )}

        {tab === "google" && (
          <div className="login-tab-content">
            <p className="login-tab-description">
              Sign in with your verified university Google account (e.g.{" "}
              <code>@ddu.ac.in</code>) to authenticate your faculty session.
            </p>
            <div className="google-login-center">
              <GoogleSignInButton onAuthSuccess={() => navigate("/")} />
            </div>
            <div className="security-notice">
              <ShieldCheck size={16} />
              <span>Institutional Single Sign-On (SSO)</span>
            </div>
          </div>
        )}

        <div className="login-footer">
          <Building2 size={15} />
          <span>Faculty of Technology · Dharmsinh Desai University, Nadiad</span>
        </div>
      </div>

      {/* INDEPENDENT FORGOT PASSWORD MODAL */}
      {showForgotModal && (
        <div className="modal-overlay" onClick={closeForgotModal}>
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-header">
              <h3>
                <KeyRound size={20} color="#2563eb" />
                <span>Faculty Password Recovery</span>
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={closeForgotModal}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {forgotError && (
                <div
                  className="alert-box error"
                  style={{
                    padding: "0.6rem 0.8rem",
                    fontSize: "0.82rem",
                    marginBottom: "1rem",
                  }}
                >
                  <span>{forgotError}</span>
                </div>
              )}

              {/* STEP 1: ENTER FACULTY EMAIL */}
              {forgotStep === 1 && (
                <form onSubmit={handleRequestOtp}>
                  <p
                    style={{
                      fontSize: "0.88rem",
                      color: "#475569",
                      marginTop: 0,
                      marginBottom: "0.75rem",
                    }}
                  >
                    Select or enter your institutional email. An OTP recovery code will be
                    generated independently for your account.
                  </p>

                  <div style={{ marginBottom: "0.75rem" }}>
                    <span
                      style={{
                        fontSize: "0.76rem",
                        fontWeight: 600,
                        color: "#64748b",
                        textTransform: "uppercase",
                        letterSpacing: "0.03em",
                      }}
                    >
                      Quick Select Registered Faculty:
                    </span>
                    <div className="faculty-quick-chips">
                      {FACULTY_ACCOUNTS.slice(0, 5).map((f) => {
                        const isSelected =
                          forgotEmail.toLowerCase() === f.email.toLowerCase();
                        return (
                          <button
                            key={f.id}
                            type="button"
                            className={`chip-btn ${isSelected ? "active" : ""}`}
                            onClick={() => {
                              setForgotEmail(f.email);
                              setTargetFaculty(f);
                              setForgotError("");
                            }}
                          >
                            {f.name.replace("Prof. ", "").replace("Dr. ", "")} ({f.shortName})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="recoveryEmail">
                      <Mail size={14} style={{ display: "inline", marginRight: "5px" }} />
                      Faculty Institutional Email
                    </label>
                    <input
                      id="recoveryEmail"
                      type="email"
                      placeholder="e.g. sandeep.suthar@ddu.ac.in"
                      value={forgotEmail}
                      onChange={(e) => {
                        setForgotEmail(e.target.value);
                        const match = FACULTY_ACCOUNTS.find(
                          (fac) =>
                            fac.email.toLowerCase() === e.target.value.trim().toLowerCase()
                        );
                        setTargetFaculty(match || null);
                      }}
                      required
                    />
                  </div>

                  <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.25rem" }}>
                    <button
                      type="button"
                      className="button outline"
                      style={{ flex: 1 }}
                      onClick={closeForgotModal}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="button primary"
                      style={{ flex: 1.5 }}
                      disabled={forgotLoading}
                    >
                      {forgotLoading ? (
                        <>
                          <RefreshCw size={15} className="spin" /> Generating OTP...
                        </>
                      ) : (
                        <>
                          Send OTP Code <ArrowRight size={15} />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 2: VERIFY OTP AND SET NEW PASSWORD */}
              {forgotStep === 2 && (
                <form onSubmit={handleResetSubmit}>
                  {targetFaculty && (
                    <div className="faculty-target-preview">
                      <img
                        src={targetFaculty.avatar || "/faculty/10-SRS.jpg"}
                        alt={targetFaculty.name}
                        className="faculty-target-avatar"
                        onError={(e) => {
                          e.target.src =
                            "https://ui-avatars.com/api/?name=" +
                            encodeURIComponent(targetFaculty.name);
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 700,
                            fontSize: "0.9rem",
                            color: "#0f172a",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {targetFaculty.name}
                        </div>
                        <div style={{ fontSize: "0.76rem", color: "#64748b" }}>
                          {targetFaculty.designation} · {targetFaculty.email}
                        </div>
                      </div>
                    </div>
                  )}

                  <div style={{ marginBottom: "1rem" }}>
                    <div className="flex-between-label">
                      <label htmlFor="otpCode" style={{ margin: 0 }}>
                        <ShieldCheck
                          size={14}
                          style={{ display: "inline", marginRight: "5px" }}
                        />
                        6-Digit Verification Code
                      </label>
                      <button
                        type="button"
                        className="forgot-link-btn"
                        style={{ fontSize: "0.75rem" }}
                        onClick={() => handleRequestOtp()}
                      >
                        Resend Code
                      </button>
                    </div>
                    <input
                      id="otpCode"
                      type="text"
                      maxLength={6}
                      placeholder="e.g. 123456"
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value.trim())}
                      style={{
                        letterSpacing: "0.25em",
                        fontSize: "1.1rem",
                        fontWeight: 700,
                        textAlign: "center",
                      }}
                      required
                    />
                    {generatedOtp && (
                      <div
                        className="demo-otp-badge"
                        onClick={() => setForgotOtp(generatedOtp)}
                        title="Click to auto-fill generated OTP"
                      >
                        <Sparkles size={13} />
                        <span>
                          Demo Code: <strong>{generatedOtp}</strong> (Click to auto-fill)
                        </span>
                      </div>
                    )}
                  </div>

                  <div style={{ marginBottom: "1rem" }}>
                    <label htmlFor="newFacultyPassword">
                      <Lock size={14} style={{ display: "inline", marginRight: "5px" }} />
                      New Password (Minimum 6 characters)
                    </label>
                    <div className="password-input-wrapper">
                      <input
                        id="newFacultyPassword"
                        type={showNewPassword ? "text" : "password"}
                        placeholder="Enter new strong password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        aria-label={showNewPassword ? "Hide password" : "Show password"}
                      >
                        {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div style={{ marginBottom: "1.25rem" }}>
                    <label htmlFor="confirmFacultyPassword">
                      <Lock size={14} style={{ display: "inline", marginRight: "5px" }} />
                      Confirm New Password
                    </label>
                    <div className="password-input-wrapper">
                      <input
                        id="confirmFacultyPassword"
                        type={showNewPassword ? "text" : "password"}
                        placeholder="Re-enter new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <button
                      type="button"
                      className="button outline"
                      style={{ flex: 1 }}
                      onClick={() => setForgotStep(1)}
                    >
                      ← Back
                    </button>
                    <button
                      type="submit"
                      className="button primary"
                      style={{ flex: 2 }}
                      disabled={forgotLoading}
                    >
                      {forgotLoading ? (
                        <>
                          <RefreshCw size={15} className="spin" /> Updating...
                        </>
                      ) : (
                        "Verify & Update Password"
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 3: SUCCESS CONFIRMATION */}
              {forgotStep === 3 && (
                <div style={{ textAlign: "center", padding: "0.5rem 0" }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: "50%",
                      background: "#ecfdf5",
                      color: "#059669",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 1rem",
                      boxShadow: "0 4px 12px rgba(16, 185, 129, 0.2)",
                    }}
                  >
                    <CheckCircle2 size={32} />
                  </div>
                  <h4
                    style={{
                      margin: "0 0 0.5rem",
                      fontSize: "1.15rem",
                      fontWeight: 700,
                      color: "#0f172a",
                    }}
                  >
                    Password Updated Successfully!
                  </h4>
                  <p
                    style={{
                      fontSize: "0.85rem",
                      color: "#475569",
                      lineHeight: 1.5,
                      marginBottom: "1.25rem",
                    }}
                  >
                    The password for <strong>{forgotEmail}</strong> has been updated. This
                    change is <em>strictly independent</em> and does not alter credentials
                    for any other faculty member.
                  </p>
                  <button
                    type="button"
                    className="button primary full-width lg"
                    onClick={handleCompleteAndLogin}
                  >
                    Proceed to Sign In with New Password
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}