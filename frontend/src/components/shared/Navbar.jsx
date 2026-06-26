import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import logo from "../../assets/Logo.png";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const links = () => {
    if (!user) return null;
    if (user.role === "user")
      return (
        <>
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/applications"
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            My Applications
          </NavLink>
          <NavLink
            to="/account"
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            Account
          </NavLink>
        </>
      );
    if (user.role === "staff")
      return (
        <>
          <NavLink
            to="/staff/pending"
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            Pending
          </NavLink>
          <NavLink
            to="/staff/completed"
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            Completed
          </NavLink>
        </>
      );
    if (user.role === "admin")
      return (
        <>
          <NavLink
            to="/admin/staff"
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            Staff Management
          </NavLink>
        </>
      );
  };

  return (
    <>
      <nav className="navbar">
        <div className="navbar-brand">
          <span>
            <img
              src={logo}
              alt="HealthPredict"
              style={{
                height: "1.5em",
                width: "auto",
              }}
            />
          </span>
          HealthPredict
        </div>
        <div className="navbar-links">
          {links()}
          {user && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                marginLeft: "0.5rem",
              }}
            >
              <span
                style={{
                  fontSize: "0.82rem",
                  color: "var(--text-muted)",
                  paddingLeft: "0.5rem",
                  borderLeft: "1px solid var(--border)",
                }}
              >
                {user.full_name?.split(" ")[0]}
              </span>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setShowLogoutConfirm(true)}
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </nav>

      {showLogoutConfirm && (
        <div
          className="modal-overlay"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 380, textAlign: "center" }}
          >
            <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>
              <img
                src={logo}
                alt="HealthPredict"
                style={{
                  height: "1.5em",
                  width: "auto",
                }}
              />
            </div>
            <h3 className="modal-title">Log out?</h3>
            <p
              style={{
                fontSize: "0.9rem",
                color: "var(--text-secondary)",
                marginBottom: "1.5rem",
              }}
            >
              You'll need to sign in again to access your account.
            </p>
            <div
              style={{
                display: "flex",
                gap: "0.75rem",
                justifyContent: "center",
              }}
            >
              <button
                className="btn btn-secondary"
                onClick={() => setShowLogoutConfirm(false)}
              >
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleLogout}>
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
