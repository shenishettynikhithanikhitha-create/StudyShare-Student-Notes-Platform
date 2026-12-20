export const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const TOKEN_KEY = "studyshare_token";
const USER_KEY = "studyshare_user";

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const getStoredUser = () => {
  try {
    return getToken() ? JSON.parse(localStorage.getItem(USER_KEY) || "null") : null;
  } catch {
    return null;
  }
};

export const saveSession = ({ token, user }) => {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* storage unavailable */
  }
};

export const clearSession = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    /* storage unavailable */
  }
};

async function request(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API}${path}`, { ...options, headers });
  } catch {
    throw new Error("Cannot reach the server. Please check that the backend is running.");
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && token) {
      clearSession();
      window.dispatchEvent(new Event("auth-expired"));
    }
    const error = new Error(data.message || "Something went wrong");
    error.status = res.status;
    throw error;
  }
  return data;
}

const json = (body) => ({
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const registerUser = (body) => request("/auth/register", { method: "POST", ...json(body) });
export const loginUser = (body) => request("/auth/login", { method: "POST", ...json(body) });

export const fetchNotes = ({ search = "", subject = "" } = {}) => {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (subject) params.set("subject", subject);
  const query = params.toString();
  return request(`/notes${query ? `?${query}` : ""}`);
};

export const fetchStats = () => request("/notes/stats");
export const createNote = (formData) => request("/notes", { method: "POST", body: formData });
export const updateNote = (id, formData) => request(`/notes/${id}`, { method: "PUT", body: formData });
export const deleteNote = (id) => request(`/notes/${id}`, { method: "DELETE" });
export const downloadUrl = (id) => `${API}/notes/${id}/download`;
