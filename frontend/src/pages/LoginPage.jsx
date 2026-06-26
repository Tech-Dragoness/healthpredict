import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { login } from "../api/auth";
import FieldInput from "../components/ui/FieldInput";
import toast from "react-hot-toast";
import logo from "../assets/Logo.png"

export default function LoginPage() {
  const navigate = useNavigate();
  const { saveAuth } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const change = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((p) => ({ ...p, [name]: null }));
    setApiError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.email) errs.email = "Email is required.";
    if (!form.password) errs.password = "Password is required.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      const res = await login({ email: form.email, password: form.password });
      const { access_token, role, must_change_password, user_id, full_name } =
        res.data;

      // Staff accidentally using user login — give generic error, don't reveal why
      if (role !== "user") {
        setApiError("Invalid email or password. Please try again.");
        setSubmitting(false);
        return;
      }

      localStorage.setItem("hp_mcp", JSON.stringify(must_change_password));
      saveAuth(access_token, {
        user_id,
        full_name,
        role,
        must_change_password,
      });
      toast.success(`Welcome back, ${full_name.split(" ")[0]}!`);
      navigate("/dashboard");
    } catch (err) {
      setApiError(
        err.message || "Invalid email or password. Please try again.",
      );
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
        <div className="card" style={{ width: "100%", maxWidth: 420 }}>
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
            <h2 style={{ marginBottom: "0.25rem" }}>Welcome Back</h2>
            <p style={{ fontSize: "0.875rem" }}>
              Sign in to your HealthPredict account
            </p>
          </div>

          {apiError && <div className="alert alert-error mb-2">{apiError}</div>}

          <form
            onSubmit={handleSubmit}
            noValidate
            style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
          >
            <FieldInput
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={change}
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
              error={errors.password}
              placeholder="Your password"
              required
              autoComplete="current-password"
            />

            <button
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              disabled={submitting}
              style={{ marginTop: "0.25rem" }}
            >
              {submitting ? (
                <>
                  <span className="spinner" /> Signing in…
                </>
              ) : (
                "Sign In"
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
            Don't have an account? <Link to="/signup">Create one</Link>
          </p>
          <p
            style={{
              textAlign: "center",
              marginTop: "0.5rem",
              fontSize: "0.8rem",
              color: "var(--text-muted)",
            }}
          >
            Are you a staff member? <Link to="/staff/login">Staff login →</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
