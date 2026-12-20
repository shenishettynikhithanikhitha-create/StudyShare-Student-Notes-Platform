import { useState } from "react";
import { loginUser, registerUser, saveSession } from "./api.js";

export default function AuthPage({ onLoggedIn, onCancel }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";
  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const switchMode = () => {
    setMode(isRegister ? "login" : "register");
    setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (isRegister && !form.name.trim()) return setError("Please enter your name");
    if (!form.email.trim()) return setError("Please enter your email");
    if (!form.password) return setError("Please enter your password");
    if (isRegister && form.password.length < 6) {
      return setError("Password must be at least 6 characters");
    }

    setLoading(true);
    try {
      const data = isRegister
        ? await registerUser(form)
        : await loginUser({ email: form.email, password: form.password });
      saveSession(data);
      onLoggedIn(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="auth-logo">S</div>
        <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
        <p className="auth-sub">
          {isRegister
            ? "Join StudyShare to share and manage your study notes."
            : "Log in to share and manage your study notes."}
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        {isRegister && (
          <label>
            Name
            <input
              type="text"
              placeholder="e.g. Nikhitha"
              value={form.name}
              onChange={update("name")}
              autoComplete="name"
            />
          </label>
        )}

        <label>
          Email
          <input
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={update("email")}
            autoComplete="email"
          />
        </label>

        <label>
          Password
          <input
            type="password"
            placeholder={isRegister ? "At least 6 characters" : "Your password"}
            value={form.password}
            onChange={update("password")}
            autoComplete={isRegister ? "new-password" : "current-password"}
          />
        </label>

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? "Please wait..." : isRegister ? "Create account" : "Log in"}
        </button>

        <p className="auth-switch">
          {isRegister ? "Already have an account?" : "New to StudyShare?"}{" "}
          <button type="button" className="link-btn" onClick={switchMode}>
            {isRegister ? "Log in" : "Create an account"}
          </button>
        </p>

        {onCancel && (
          <button type="button" className="link-btn auth-back" onClick={onCancel}>
            ← Back to notes
          </button>
        )}
      </form>
    </div>
  );
}
