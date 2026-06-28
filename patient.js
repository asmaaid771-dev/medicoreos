// MediCoreOS - Patient dashboard
const user = requireRole("patient");
let state = { tab: "profile", me: null, doctors: [], appointments: [], rx: [], reports: [] };

document.getElementById("hello").textContent = user ? user.name : "";
document.getElementById("logoutBtn").addEventListener("click", logout);

const langSel = document.getElementById("langSel");
langSel.value = getLang();
langSel.addEventListener("change", () => { setLang(langSel.value); render(); });

const themeBtn = document.getElementById("themeBtn");
themeBtn.textContent = localStorage.getItem("theme") === "dark" ? "☀" : "☾";
themeBtn.addEventListener("click", () => {
  const next = (localStorage.getItem("theme") || "light") === "light" ? "dark" : "light";
  setTheme(next);
  themeBtn.textContent = next === "dark" ? "☀" : "☾";
});

document.querySelectorAll(".nav-link").forEach(el => {
  el.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach(x => x.classList.remove("active"));
    el.classList.add("active");
    state.tab = el.dataset.tab;
    render();
  });
});

applyTranslations();
loadAll().then(render);

async function loadAll() {
  try {
    const [meList, doctors, appts, rx, reports] = await Promise.all([
      api("/patients"), api("/doctors"), api("/appointments"),
      api("/prescriptions"), api("/reports"),
    ]);
    state.me = meList[0] || null;
    state.doctors = doctors;
    state.appointments = appts;
    state.rx = rx;
    state.reports = reports;
  } catch (err) { toast(err.message); }
}

function render() {
  applyTranslations();
  const m = document.getElementById("main");
  if (state.tab === "profile") m.innerHTML = renderProfile();
  else if (state.tab === "book") m.innerHTML = renderBook();
  else if (state.tab === "appointments") m.innerHTML = renderAppts();
  else if (state.tab === "rx") m.innerHTML = renderRx();
  else if (state.tab === "reports") m.innerHTML = renderReports();
  applyTranslations();
  bind();
}

function renderProfile() {
  const p = state.me || {};
  return `<div class="card">
    <h2>${t("profile")}</h2>
    <p class="muted">${t("welcome")}, ${escapeHTML(user.name)} (${escapeHTML(p.patient_code||"")})</p>
    <form id="profileForm">
      <div class="form-grid">
        <div><label>${t("name")}</label><input name="name" value="${escapeHTML(p.name||"")}" required /></div>
        <div><label>${t("email")}</label><input value="${escapeHTML(p.email||"")}" disabled /></div>
        <div><label>${t("age")}</label><input name="age" type="number" min="0" value="${p.age||0}" /></div>
        <div><label>${t("gender")}</label>
          <select name="gender">
            <option value="">-</option>
            <option ${p.gender==='Male'?'selected':''}>Male</option>
            <option ${p.gender==='Female'?'selected':''}>Female</option>
            <option ${p.gender==='Other'?'selected':''}>Other</option>
          </select></div>
        <div style="grid-column:1/-1"><label>${t("address")}</label><input name="address" value="${escapeHTML(p.address||"")}" /></div>
        <div><label>${t("new_password")}</label><input name="password" type="password" /></div>
      </div>
      <div style="margin-top:14px"><button class="btn btn-primary">${t("update_profile")}</button></div>
    </form>
  </div>`;
}

function renderBook() {
  const opts = state.doctors.map(d =>
    `<option value="${d.id}">${escapeHTML(d.name)} - ${escapeHTML(d.specialty||"-")}</option>`
  ).join("");
  return `<div class="card">
    <h2>${t("book_appointment")}</h2>
    <form id="bookForm">
      <div class="form-grid">
        <div><label>${t("doctor")}</label><select name="doctor_id" required><option value="">${t("select")}...</option>${opts}</select></div>
        <div><label>${t("date")}</label><input name="date" type="date" required /></div>
        <div><label>${t("time")}</label><input name="time" type="time" required /></div>
        <div style="grid-column:1/-1"><label>${t("reason")}</label><input name="reason" /></div>
      </div>
      <div style="margin-top:14px"><button class="btn btn-primary">${t("book_appointment")}</button></div>
    </form>
  </div>`;
}

function renderAppts() {
  const rows = state.appointments.map(a => `
    <tr>
      <td>${escapeHTML(a.doctor_name)}</td>
      <td>${escapeHTML(a.date)}</td>
      <td>${escapeHTML(a.time)}</td>
      <td>${escapeHTML(a.reason||"-")}</td>
      <td>${statusBadge(a.status)}</td>
      <td><div class="btn-row">
        ${a.status !== "cancelled" ? `
          <button class="btn btn-sm btn-warn" data-action="reschedule" data-id="${a.id}">${t("reschedule")}</button>
          <button class="btn btn-sm btn-danger" data-action="cancel" data-id="${a.id}">${t("cancel")}</button>
        ` : ""}
      </div></td>
    </tr>`).join("");
  return `<div class="card">
    <div class="section-head"><h2>${t("appointment_history")}</h2></div>
    <div class="table-wrap"><table>
      <thead><tr><th>${t("doctor")}</th><th>${t("date")}</th><th>${t("time")}</th>
        <th>${t("reason")}</th><th>${t("status")}</th><th>${t("actions")}</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="6" class="empty">${t("no_data")}</td></tr>`}</tbody>
    </table></div>
  </div>`;
}

function renderRx() {
  const rows = state.rx.map(r => `
    <tr>
      <td>${escapeHTML(r.doctor_name)}</td>
      <td>${escapeHTML(r.medication)}</td>
      <td>${escapeHTML(r.dosage)}</td>
      <td style="white-space:pre-wrap">${escapeHTML(r.instructions||"")}</td>
      <td>${(r.created_at||"").slice(0,10)}</td>
    </tr>`).join("");
  return `<div class="card">
    <div class="section-head"><h2>${t("my_prescriptions")}</h2></div>
    <div class="table-wrap"><table>
      <thead><tr><th>${t("doctor")}</th><th>${t("medication")}</th>
        <th>${t("dosage")}</th><th>${t("instructions")}</th><th>${t("date")}</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="5" class="empty">${t("no_data")}</td></tr>`}</tbody>
    </table></div>
  </div>`;
}

function renderReports() {
  const rows = state.reports.map(r => `
    <tr>
      <td>${escapeHTML(r.doctor_name)}</td>
      <td>${escapeHTML(r.title)}</td>
      <td style="white-space:pre-wrap">${escapeHTML(r.content)}</td>
      <td>${(r.created_at||"").slice(0,10)}</td>
    </tr>`).join("");
  return `<div class="card">
    <div class="section-head"><h2>${t("my_reports")}</h2></div>
    <div class="table-wrap"><table>
      <thead><tr><th>${t("doctor")}</th><th>${t("title")}</th>
        <th>${t("content")}</th><th>${t("date")}</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="4" class="empty">${t("no_data")}</td></tr>`}</tbody>
    </table></div>
  </div>`;
}

function bind() {
  document.querySelectorAll("[data-action]").forEach(b => b.addEventListener("click", handle));
  const pf = document.getElementById("profileForm");
  if (pf) pf.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(pf).entries());
    Object.keys(data).forEach(k => data[k] === "" && delete data[k]);
    try {
      await api("/patients/" + state.me.id, { method: "PUT", body: JSON.stringify(data) });
      await loadAll(); render(); toast("Saved");
    } catch (err) { toast(err.message); }
  });
  const bf = document.getElementById("bookForm");
  if (bf) bf.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(bf).entries());
    try {
      await api("/appointments", { method: "POST", body: JSON.stringify(data) });
      toast("Appointment booked");
      state.tab = "appointments";
      document.querySelectorAll(".nav-link").forEach(x => x.classList.toggle("active", x.dataset.tab === "appointments"));
      await loadAll(); render();
    } catch (err) { toast(err.message); }
  });
}

async function handle(e) {
  const a = e.currentTarget.dataset.action;
  const id = e.currentTarget.dataset.id;
  try {
    if (a === "cancel") {
      if (!confirm("Cancel this appointment?")) return;
      await api(`/appointments/${id}/status`, { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });
      await loadAll(); render(); return;
    }
    if (a === "reschedule") {
      openModal(`
        <h3>${t("reschedule")}</h3>
        <form>
          <div class="form-grid">
            <div><label>${t("date")}</label><input name="date" type="date" required /></div>
            <div><label>${t("time")}</label><input name="time" type="time" required /></div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn" data-close>${t("cancel")}</button>
            <button class="btn btn-primary">${t("save")}</button>
          </div>
        </form>
      `, async (data, close) => {
        await api(`/appointments/${id}/reschedule`, { method: "PUT", body: JSON.stringify(data) });
        close(); await loadAll(); render();
      });
    }
  } catch (err) { toast(err.message); }
}
