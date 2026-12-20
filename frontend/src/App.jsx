import { useCallback, useEffect, useRef, useState } from "react";
import AuthPage from "./AuthPage.jsx";
import {
  clearSession,
  createNote,
  deleteNote,
  downloadUrl,
  fetchNotes,
  fetchStats,
  getStoredUser,
  updateNote,
} from "./api.js";
import "./App.css";

const MAX_SIZE = 10 * 1024 * 1024;
const emptyForm = { title: "", subject: "", uploaderName: "", description: "" };

const formatDate = (value) => new Date(value).toLocaleDateString("en-GB");

function validateForm(form, file, fileRequired) {
  if (!form.title.trim()) return "Please enter a note title";
  if (!form.subject.trim()) return "Please enter a subject";
  if (fileRequired && !file) return "Please choose a PDF file";
  if (file) {
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) return "Only PDF files are allowed";
    if (file.size > MAX_SIZE) return "File is too large (maximum 10 MB)";
  }
  return "";
}

function buildFormData(form, file) {
  const data = new FormData();
  Object.entries(form).forEach(([key, value]) => data.append(key, value));
  if (file) data.append("file", file);
  return data;
}

export default function App() {
  const [user, setUser] = useState(getStoredUser);

  const [notes, setNotes] = useState([]);
  const [stats, setStats] = useState({ total: 0, subjects: [] });
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("");
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fileInput = useRef(null);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [editFile, setEditFile] = useState(null);
  const [editError, setEditError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      setStats(await fetchStats());
    } catch {
      /* the list shows the connection error */
    }
  }, []);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setListError("");
    try {
      setNotes(await fetchNotes({ search: search.trim(), subject }));
    } catch (err) {
      setNotes([]);
      setListError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, subject]);

  useEffect(() => {
    const timer = setTimeout(loadNotes, 250);
    return () => clearTimeout(timer);
  }, [loadNotes]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setNotice("Your session expired. Please log in again.");
    };
    window.addEventListener("auth-expired", onExpired);
    return () => window.removeEventListener("auth-expired", onExpired);
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const refresh = () => {
    loadNotes();
    loadStats();
  };

  const logout = () => {
    clearSession();
    setUser(null);
    setNotice("You have been logged out.");
  };

  const handleLoggedIn = (loggedInUser) => {
    setUser(loggedInUser);
    setNotice(`Welcome, ${loggedInUser.name}!`);
  };

  const canModify = (note) => Boolean(user) && (!note.owner || note.owner === user.id);

  const handleShare = async (e) => {
    e.preventDefault();
    setFormError("");
    const problem = validateForm(form, file, true);
    if (problem) return setFormError(problem);

    setSubmitting(true);
    try {
      await createNote(buildFormData(form, file));
      setForm(emptyForm);
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setNotice("Note shared successfully!");
      refresh();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (note) => {
    setEditing(note);
    setEditForm({
      title: note.title,
      subject: note.subject,
      uploaderName: note.uploaderName || "",
      description: note.description || "",
    });
    setEditFile(null);
    setEditError("");
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditError("");
    const problem = validateForm(editForm, editFile, false);
    if (problem) return setEditError(problem);

    setSaving(true);
    try {
      await updateNote(editing._id, buildFormData(editForm, editFile));
      setEditing(null);
      setNotice("Note updated.");
      refresh();
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (note) => {
    if (!window.confirm(`Delete "${note.title}"? This cannot be undone.`)) return;
    try {
      await deleteNote(note._id);
      setNotice("Note deleted.");
      refresh();
    } catch (err) {
      setNotice(err.message);
    }
  };

  const goToShare = () => {
    document.getElementById("share")?.scrollIntoView({ behavior: "smooth" });
  };

  // Not logged in: the login / create account page is the first thing people see
  if (!user) {
    return <AuthPage onLoggedIn={handleLoggedIn} />;
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-logo">S</span>
          <span className="brand-name">StudyShare</span>
        </div>
        <div className="topbar-actions">
          <span className="hello">
            Hi, <strong>{user.name}</strong>
          </span>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      {notice && <div className="toast">{notice}</div>}

      <main className="container">
        <section className="hero">
          <div className="hero-text">
            <p className="eyebrow">Study together, grow together</p>
            <h1>
              Good notes make <span>great progress.</span>
            </h1>
            <p className="hero-sub">
              Find helpful study material shared by students. Upload your notes and make learning
              easier for everyone.
            </p>
            <a className="btn btn-primary btn-lg" href="#notes">
              Explore notes ↓
            </a>
          </div>
        </section>

        <section className="stats">
          <div>
            <strong>{stats.total}</strong>
            <span>Notes available</span>
          </div>
          <div>
            <strong>{stats.subjects.length}</strong>
            <span>Subjects</span>
          </div>
          <div>
            <strong>PDF</strong>
            <span>Easy downloads</span>
          </div>
        </section>

        <section id="notes" className="section">
          <p className="eyebrow">The community library</p>
          <div className="section-head">
            <div>
              <h2>Explore study notes</h2>
              <p className="muted">Search for the material you need.</p>
            </div>
            <span className="muted">
              {notes.length} {notes.length === 1 ? "note" : "notes"}
            </span>
          </div>

          <div className="filters">
            <input
              type="search"
              placeholder="Search notes, subjects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">All subjects</option>
              {stats.subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {listError && <div className="alert alert-error">{listError}</div>}

          {loading ? (
            <p className="muted center">Loading notes...</p>
          ) : notes.length === 0 && !listError ? (
            <div className="empty">
              <h3>No notes found yet</h3>
              <p className="muted">
                {search || subject
                  ? "Try a different search or subject."
                  : "Be the first to share a useful PDF with your community."}
              </p>
            </div>
          ) : (
            <div className="grid">
              {notes.map((note) => (
                <article className="card" key={note._id}>
                  <div className="card-top">
                    <span className="badge badge-pdf">PDF</span>
                    <span className="badge badge-subject">{note.subject}</span>
                  </div>
                  <h3>{note.title}</h3>
                  <p className="card-desc">{note.description || "No description added."}</p>
                  <div className="card-meta">
                    <span>By {note.uploaderName || "Anonymous"}</span>
                    <span>{formatDate(note.createdAt)}</span>
                  </div>
                  <div className="card-actions">
                    <a className="btn btn-primary grow" href={downloadUrl(note._id)}>
                      ↓ Download PDF
                    </a>
                    {canModify(note) && (
                      <>
                        <button
                          type="button"
                          className="btn btn-icon"
                          title="Edit"
                          aria-label={`Edit ${note.title}`}
                          onClick={() => openEdit(note)}
                        >
                          ✎
                        </button>
                        <button
                          type="button"
                          className="btn btn-icon btn-danger"
                          title="Delete"
                          aria-label={`Delete ${note.title}`}
                          onClick={() => handleDelete(note)}
                        >
                          ✕
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section id="share" className="share">
          <div className="share-text">
            <p className="eyebrow">Give back to the community</p>
            <h2>Share what you know.</h2>
            <p className="muted">
              Have notes that helped you? Upload them so another student can learn from them too.
            </p>
          </div>

          <form className="share-form" onSubmit={handleShare} noValidate>
              <div className="form-head">
                <h3>Add a new resource</h3>
                <small>Fields marked * are required</small>
              </div>

              {formError && <div className="alert alert-error">{formError}</div>}

              <label>
                Note title *
                <input
                  type="text"
                  placeholder="e.g. Database Management Unit 1"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </label>

              <div className="row">
                <label>
                  Subject *
                  <input
                    type="text"
                    placeholder="e.g. DBMS"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  />
                </label>
                <label>
                  Your name
                  <input
                    type="text"
                    placeholder={`e.g. ${user.name}`}
                    value={form.uploaderName}
                    onChange={(e) => setForm({ ...form, uploaderName: e.target.value })}
                  />
                </label>
              </div>

              <label>
                Description
                <textarea
                  rows={3}
                  placeholder="What topics are covered in these notes?"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </label>

              <label>
                PDF file *
                <input
                  ref={fileInput}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setFile(e.target.files[0] || null)}
                />
                <small>PDF only · Maximum file size 10 MB</small>
              </label>

              <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                {submitting ? "Uploading..." : "Share notes →"}
              </button>
            </form>
        </section>
      </main>

      <footer className="footer">
        <span>StudyShare · Student Notes Platform</span>
        <button type="button" className="link-btn" onClick={goToShare}>
          Share notes
        </button>
      </footer>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveEdit}
            noValidate
          >
            <h3>Edit note</h3>
            {editError && <div className="alert alert-error">{editError}</div>}

            <label>
              Note title *
              <input
                type="text"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              />
            </label>
            <div className="row">
              <label>
                Subject *
                <input
                  type="text"
                  value={editForm.subject}
                  onChange={(e) => setEditForm({ ...editForm, subject: e.target.value })}
                />
              </label>
              <label>
                Your name
                <input
                  type="text"
                  value={editForm.uploaderName}
                  onChange={(e) => setEditForm({ ...editForm, uploaderName: e.target.value })}
                />
              </label>
            </div>
            <label>
              Description
              <textarea
                rows={3}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              />
            </label>
            <label>
              Replace PDF (optional)
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setEditFile(e.target.files[0] || null)}
              />
            </label>

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
