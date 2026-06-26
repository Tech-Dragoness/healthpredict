import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { signup } from "../api/auth";
import { validate } from "../utils/validation";
import FieldInput from "../components/ui/FieldInput";
import toast from "react-hot-toast";
import logo from "../assets/Logo.png"

const GENDER_OPTIONS = ["male", "female", "other"];

function WhyModal({ onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          ✕
        </button>
        <h3 className="modal-title">Why do we ask for this?</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <h4 style={{ marginBottom: "0.4rem", color: "var(--green-700)" }}>
              📅 Date of Birth (Age)
            </h4>
            <p style={{ fontSize: "0.9rem" }}>
              Normal blood test values change throughout life. For example,
              haemoglobin levels that are perfectly healthy for a 25-year-old
              may indicate a concern in a 65-year-old. Knowing your age helps
              our system give you a more relevant and accurate health picture.
            </p>
          </div>
          <div>
            <h4 style={{ marginBottom: "0.4rem", color: "var(--green-700)" }}>
              ⚧ Gender
            </h4>
            <p style={{ fontSize: "0.9rem" }}>
              Men and women naturally have different healthy ranges for many
              blood markers. For instance, women typically have lower
              haemoglobin than men, and cholesterol risk thresholds differ
              between sexes — especially after menopause. Without this
              information, the assessment could flag normal values as abnormal,
              or miss something important.
            </p>
          </div>
          <p
            style={{
              fontSize: "0.8125rem",
              color: "var(--text-muted)",
              borderTop: "1px solid var(--border)",
              paddingTop: "0.75rem",
            }}
          >
            This information is used only for assessment purposes and is never
            shared with third parties.
          </p>
        </div>
      </div>
    </div>
  );
}

const today = new Date().toISOString().split("T")[0];

export default function SignupPage() {
  const navigate = useNavigate();
  const { saveAuth } = useAuth();
  const [showWhy, setShowWhy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");

  const [form, setForm] = useState({
    full_name: "",
    date_of_birth: "",
    gender: "",
    email: "",
    password: "",
    confirm_password: "",
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const change = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (touched[name]) {
      const errs = validate({ [name]: value });
      setErrors((prev) => ({ ...prev, [name]: errs[name] || null }));
    }
    setApiError("");
  };

  const blur = (e) => {
    const { name, value } = e.target;
    setTouched((t) => ({ ...t, [name]: true }));
    const errs = validate({ [name]: value });
    setErrors((prev) => ({ ...prev, [name]: errs[name] || null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Validate all fields
    const allErrors = validate({
      fullName: form.full_name,
      dob: form.date_of_birth,
      gender: form.gender,
      email: form.email,
      password: form.password,
    });
    // Confirm password
    if (form.password !== form.confirm_password)
      allErrors.confirm_password = "Passwords do not match.";
    if (!form.confirm_password)
      allErrors.confirm_password = "Please confirm your password.";

    setErrors(allErrors);
    setTouched({
      full_name: true,
      date_of_birth: true,
      gender: true,
      email: true,
      password: true,
      confirm_password: true,
    });

    if (Object.values(allErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      const res = await signup({
        full_name: form.full_name.trim(),
        date_of_birth: form.date_of_birth,
        gender: form.gender,
        email: form.email,
        password: form.password,
      });
      const { access_token, role, must_change_password, user_id, full_name } =
        res.data;
      localStorage.setItem("hp_mcp", JSON.stringify(must_change_password));
      saveAuth(access_token, {
        user_id,
        full_name,
        role,
        must_change_password,
      });
      toast.success(`Welcome, ${full_name.split(" ")[0]}! 🌿`);
      navigate("/dashboard");
    } catch (err) {
      setApiError(err.message || "Signup failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg-page)",
        display: "flex",
        flexDirection: "column",
        padding: "2rem 1rem",
      }}
    >
      {showWhy && <WhyModal onClose={() => setShowWhy(false)} />}
      <div>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => navigate("/")}
          style={{ marginBottom: "1rem" }}
        >
          ← Back to home
        </button>
      </div>
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div className="card" style={{ width: "100%", maxWidth: 480 }}>
          <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
            <div style={{ fontSize: "2.25rem", marginBottom: "0.5rem" }}>
              <img
                src={logo}
                alt="HealthPredict"
                style={{
                  height: "1.5em",
                  width: "auto",
                }}
              />
            </div>
            <h2 style={{ marginBottom: "0.25rem" }}>Create Account</h2>
            <p style={{ fontSize: "0.875rem" }}>
              Join HealthPredict — it's free
            </p>
          </div>

          {apiError && <div className="alert alert-error mb-2">{apiError}</div>}

          <form
            onSubmit={handleSubmit}
            noValidate
            style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
          >
            <FieldInput
              label="Full Name"
              name="full_name"
              value={form.full_name}
              onChange={change}
              onBlur={blur}
              error={errors.full_name || errors.fullName}
              placeholder="e.g. Jane Smith"
              required
            />

            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <label htmlFor="date_of_birth">
                  Date of Birth <span style={{ color: "var(--error)" }}>*</span>
                </label>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }}
                  onClick={() => setShowWhy(true)}
                >
                  Why do we need this info?
                </button>
              </div>
              <input
                id="date_of_birth"
                type="date"
                name="date_of_birth"
                max={today}
                value={form.date_of_birth}
                onChange={change}
                onBlur={blur}
                className={errors.dob || errors.date_of_birth ? "error" : ""}
              />
              {(errors.dob || errors.date_of_birth) && (
                <span className="error-msg">
                  ⚠ {errors.dob || errors.date_of_birth}
                </span>
              )}
            </div>

            <div className="form-group">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <label htmlFor="gender">
                  Gender <span style={{ color: "var(--error)" }}>*</span>
                </label>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }}
                  onClick={() => setShowWhy(true)}
                >
                  Why do we need this?
                </button>
              </div>
              <select
                id="gender"
                name="gender"
                value={form.gender}
                onChange={change}
                onBlur={blur}
                className={errors.gender ? "error" : ""}
              >
                <option value="">Select gender…</option>
                {GENDER_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g.charAt(0).toUpperCase() + g.slice(1)}
                  </option>
                ))}
              </select>
              {errors.gender && (
                <span className="error-msg">⚠ {errors.gender}</span>
              )}
            </div>

            <FieldInput
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={change}
              onBlur={blur}
              error={errors.email}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />

            <FieldInput
              label="Password"
              name="password"
              type="password"
              value={form.password}
              onChange={change}
              onBlur={blur}
              error={errors.password}
              placeholder="Min 8 chars, upper, lower, number, special"
              required
              autoComplete="new-password"
              hint="Must include uppercase, lowercase, number & special character"
            />

            <FieldInput
              label="Confirm Password"
              name="confirm_password"
              type="password"
              value={form.confirm_password}
              onChange={change}
              onBlur={blur}
              error={errors.confirm_password}
              placeholder="Repeat your password"
              required
              autoComplete="new-password"
            />

            <button
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              disabled={submitting}
              style={{ marginTop: "0.5rem" }}
            >
              {submitting ? (
                <>
                  <span className="spinner" /> Creating account…
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <p
            style={{
              textAlign: "center",
              marginTop: "1.25rem",
              fontSize: "0.875rem",
              color: "var(--text-muted)",
            }}
          >
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
