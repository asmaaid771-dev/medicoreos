// MediCoreOS - shared API + auth helpers
const API_BASE = "/api";

function getToken() { return localStorage.getItem("token"); }
function setAuth(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}
function getUser() {
  try { return JSON.parse(localStorage.getItem("user")); }
  catch { return null; }
}
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  location.href = "/login.html";
}

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = "Bearer " + token;
  const res = await fetch(API_BASE + path, { ...options, headers });
  let data = null;
  try { data = await res.json(); } catch { /* no body */ }
  if (!res.ok) {
    const msg = (data && data.error) || ("HTTP " + res.status);
    if (res.status === 401) {
      logout(); return Promise.reject(new Error(msg));
    }
    throw new Error(msg);
  }
  return data;
}

function toast(msg, kind = "info") {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2400);
}

function requireRole(...roles) {
  const u = getUser();
  if (!u) { location.href = "/login.html"; return null; }
  if (!roles.includes(u.role)) {
    location.href = "/" + u.role + ".html";
    return null;
  }
  return u;
}

function statusBadge(s) {
  const cls = {
    active: "badge-ok", inactive: "badge-muted",
    pending: "badge-warn", confirmed: "badge-ok",
    cancelled: "badge-danger", rejected: "badge-danger",
  }[s] || "badge-info";
  return `<span class="badge ${cls}">${t(s) || s}</span>`;
}

function escapeHTML(s) {
  if (s == null) return "";
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

// Apply theme + lang as early as possible
(function bootTheme() {
  const theme = localStorage.getItem("theme") || "light";
  document.documentElement.setAttribute("data-theme", theme);
  const lang = localStorage.getItem("lang") || "en";
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
})();

function setTheme(t) {
  localStorage.setItem("theme", t);
  document.documentElement.setAttribute("data-theme", t);
}

// Modal helper
function openModal(html, onSubmit) {
  const wrap = document.createElement("div");
  wrap.className = "modal-backdrop open";
  wrap.innerHTML = `<div class="modal">${html}</div>`;
  document.body.appendChild(wrap);
  const form = wrap.querySelector("form");
  const close = () => wrap.remove();
  wrap.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", close));
  if (form && onSubmit) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      try {
        await onSubmit(data, close);
      } catch (err) {
        toast(err.message || "Error", "error");
      }
    });
  }
  return wrap;
}
