// MediCoreOS - Admin dashboard
const user = requireRole("admin");
let state = { tab: "overview", doctors: [], patients: [], appointments: [], stats: {}, settings: {} };

document.getElementById("hello").textContent = (user ? user.name : "");
document.getElementById("logoutBtn").addEventListener("click", logout);

const langSel = document.getElementById("langSel");
langSel.value = getLang();
langSel.addEventListener("change", () => { setLang(langSel.value); render(); });

const themeBtn = document.getElementById("themeBtn");
themeBtn.addEventListener("click", () => {
  const next = (localStorage.getItem("theme") || "light") === "light" ? "dark" : "light";
  setTheme(next);
  themeBtn.textContent = next === "dark" ? "☀" : "☾";
});
themeBtn.textContent = (localStorage.getItem("theme") === "dark") ? "☀" : "☾";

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
    const [doctors, patients, appointments, stats, settings] = await Promise.all([
      api("/doctors"), api("/patients"), api("/appointments"),
      api("/stats"), api("/settings"),
    ]);
    state.doctors = doctors; state.patients = patients;
    state.appointments = appointments; state.stats = stats; state.settings = settings;
  } catch (err) { toast(err.message); }
}

function render() {
  applyTranslations();
  const m = document.getElementById("main");
  if (state.tab === "overview") m.innerHTML = renderOverview();
  else if (state.tab === "doctors") m.innerHTML = renderDoctors();
  else if (state.tab === "patients") m.innerHTML = renderPatients();
  else if (state.tab === "appointments") m.innerHTML = renderAppointments();
  else if (state.tab === "settings") m.innerHTML = renderSettings();
  applyTranslations();
  bindActions();
}

function renderOverview() {
  const s = state.stats;
  const cards = [
    ["total_users", s.users || 0],
    ["total_doctors", s.doctors || 0],
    ["total_patients", s.patients || 0],
    ["total_appointments", s.appointments || 0],
    ["pending", s.pending || 0],
    ["confirmed", s.confirmed || 0],
    ["cancelled", s.cancelled || 0],
    ["active", s.active_users || 0],
  ].map(([k, v]) => `<div class="stat"><div class="label">${t(k)}</div><div class="value">${v}</div></div>`).join("");
  const recent = state.appointments.slice(0, 6).map(a => `
    <tr>
      <td>${escapeHTML(a.patient_name)}</td>
      <td>${escapeHTML(a.doctor_name)}</td>
      <td>${escapeHTML(a.date)} ${escapeHTML(a.time)}</td>
      <td>${statusBadge(a.status)}</td>
    </tr>`).join("");
  return `
    <h2>${t("dashboard")}</h2>
    <div class="stats-grid">${cards}</div>
    <div class="card">
      <div class="section-head"><h3>${t("appointments")}</h3></div>
      <div class="table-wrap"><table>
        <thead><tr><th>${t("patient")}</th><th>${t("doctor")}</th><th>${t("date")}</th><th>${t("status")}</th></tr></thead>
        <tbody>${recent || `<tr><td colspan="4" class="empty">${t("no_data")}</td></tr>`}</tbody>
      </table></div>
    </div>`;
}

function renderDoctors() {
  const rows = state.doctors.map(d => `
    <tr>
      <td>${escapeHTML(d.name)}</td>
      <td>${escapeHTML(d.email)}</td>
      <td>${escapeHTML(d.specialty || "-")}</td>
      <td>${escapeHTML(d.phone || "-")}</td>
      <td>${statusBadge(d.status)}</td>
      <td><div class="btn-row">
        <button class="btn btn-sm" data-action="edit-doc" data-id="${d.id}">${t("edit")}</button>
        <button class="btn btn-sm ${d.status==='active'?'btn-warn':'btn-ok'}" data-action="toggle-doc" data-id="${d.id}">
          ${d.status==='active'?t("deactivate"):t("activate")}</button>
        <button class="btn btn-sm btn-danger" data-action="del-doc" data-id="${d.id}">${t("delete")}</button>
      </div></td>
    </tr>`).join("");
  return `
    <div class="card">
      <div class="section-head">
        <h2>${t("doctors")}</h2>
        <button class="btn btn-primary" data-action="add-doc">+ ${t("add_doctor")}</button>
      </div>
      <div class="table-wrap"><table>
        <thead><tr>
          <th>${t("name")}</th><th>${t("email")}</th><th>${t("specialty")}</th>
          <th>${t("phone")}</th><th>${t("status")}</th><th>${t("actions")}</th>
        </tr></thead>
        <tbody>${rows || `<tr><td colspan="6" class="empty">${t("no_data")}</td></tr>`}</tbody>
      </table></div>
    </div>`;
}

function renderPatients() {
  const rows = state.patients.map(p => `
    <tr>
      <td>${escapeHTML(p.patient_code)}</td>
      <td>${escapeHTML(p.name)}</td>
      <td>${escapeHTML(p.email)}</td>
      <td>${p.age || "-"}</td>
      <td>${escapeHTML(p.gender || "-")}</td>
      <td>${statusBadge(p.status)}</td>
      <td><div class="btn-row">
        <button class="btn btn-sm" data-action="edit-pat" data-id="${p.id}">${t("edit")}</button>
        <button class="btn btn-sm ${p.status==='active'?'btn-warn':'btn-ok'}" data-action="toggle-pat" data-id="${p.id}">
          ${p.status==='active'?t("deactivate"):t("activate")}</button>
        <button class="btn btn-sm btn-danger" data-action="del-pat" data-id="${p.id}">${t("delete")}</button>
      </div></td>
    </tr>`).join("");
  return `
    <div class="card">
      <div class="section-head">
        <h2>${t("patients")}</h2>
        <button class="btn btn-primary" data-action="add-pat">+ ${t("add_patient")}</button>
      </div>
      <div class="table-wrap"><table>
        <thead><tr>
          <th>Code</th><th>${t("name")}</th><th>${t("email")}</th><th>${t("age")}</th>
          <th>${t("gender")}</th><th>${t("status")}</th><th>${t("actions")}</th>
        </tr></thead>
        <tbody>${rows || `<tr><td colspan="7" class="empty">${t("no_data")}</td></tr>`}</tbody>
      </table></div>
    </div>`;
}

function renderAppointments() {
  const rows = state.appointments.map(a => `
    <tr>
      <td>${escapeHTML(a.patient_name)}</td>
      <td>${escapeHTML(a.doctor_name)}</td>
      <td>${escapeHTML(a.date)}</td>
      <td>${escapeHTML(a.time)}</td>
      <td>${escapeHTML(a.reason || "-")}</td>
      <td>${statusBadge(a.status)}</td>
      <td><div class="btn-row">
        <button class="btn btn-sm btn-ok" data-action="appt-status" data-id="${a.id}" data-val="confirmed">${t("confirm")}</button>
        <button class="btn btn-sm btn-danger" data-action="appt-status" data-id="${a.id}" data-val="cancelled">${t("cancel")}</button>
        <button class="btn btn-sm btn-warn" data-action="appt-reschedule" data-id="${a.id}">${t("reschedule")}</button>
      </div></td>
    </tr>`).join("");
  return `
    <div class="card">
      <div class="section-head"><h2>${t("appointments")}</h2></div>
      <div class="table-wrap"><table>
        <thead><tr>
          <th>${t("patient")}</th><th>${t("doctor")}</th><th>${t("date")}</th><th>${t("time")}</th>
          <th>${t("reason")}</th><th>${t("status")}</th><th>${t("actions")}</th>
        </tr></thead>
        <tbody>${rows || `<tr><td colspan="7" class="empty">${t("no_data")}</td></tr>`}</tbody>
      </table></div>
    </div>`;
}

function renderSettings() {
  const s = state.settings || {};
  return `
    <div class="card">
      <h2>${t("settings")}</h2>
      <form id="settingsForm">
        <div class="form-grid">
          <div><label>${t("hospital_name")}</label><input name="hospital_name" value="${escapeHTML(s.hospital_name||"")}" /></div>
          <div><label>${t("email")}</label><input name="email" value="${escapeHTML(s.email||"")}" /></div>
          <div><label>${t("phone")}</label><input name="phone" value="${escapeHTML(s.phone||"")}" /></div>
          <div><label>${t("working_hours")}</label><input name="working_hours" value="${escapeHTML(s.working_hours||"")}" /></div>
          <div><label>${t("theme")}</label>
            <select name="theme">
              <option value="light" ${s.theme==='light'?'selected':''}>${t("light")}</option>
              <option value="dark" ${s.theme==='dark'?'selected':''}>${t("dark")}</option>
            </select>
          </div>
          <div><label>${t("language")}</label>
            <select name="language">
              <option value="en" ${s.language==='en'?'selected':''}>English</option>
              <option value="fr" ${s.language==='fr'?'selected':''}>Français</option>
              <option value="ar" ${s.language==='ar'?'selected':''}>العربية</option>
            </select>
          </div>
        </div>
        <div style="margin-top:14px"><button class="btn btn-primary">${t("save")}</button></div>
      </form>
    </div>`;
}

function bindActions() {
  document.querySelectorAll("[data-action]").forEach(b => b.addEventListener("click", handleAction));
  const sf = document.getElementById("settingsForm");
  if (sf) sf.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(sf).entries());
    try {
      state.settings = await api("/settings", { method: "PUT", body: JSON.stringify(data) });
      setTheme(state.settings.theme || "light");
      setLang(state.settings.language || "en");
      themeBtn.textContent = (state.settings.theme === "dark") ? "☀" : "☾";
      toast("Saved");
      render();
    } catch (err) { toast(err.message); }
  });
}

async function handleAction(e) {
  const a = e.currentTarget.dataset.action;
  const id = e.currentTarget.dataset.id;
  try {
    if (a === "add-doc") return openDoctorForm();
    if (a === "edit-doc") return openDoctorForm(state.doctors.find(x => x.id == id));
    if (a === "del-doc") {
      if (!confirm("Delete this doctor?")) return;
      await api("/doctors/" + id, { method: "DELETE" });
      await loadAll(); render(); toast("Deleted"); return;
    }
    if (a === "toggle-doc") {
      const d = state.doctors.find(x => x.id == id);
      await api("/doctors/" + id, { method: "PUT", body: JSON.stringify({ status: d.status==='active'?'inactive':'active' }) });
      await loadAll(); render(); return;
    }
    if (a === "add-pat") return openPatientForm();
    if (a === "edit-pat") return openPatientForm(state.patients.find(x => x.id == id));
    if (a === "del-pat") {
      if (!confirm("Delete this patient?")) return;
      await api("/patients/" + id, { method: "DELETE" });
      await loadAll(); render(); toast("Deleted"); return;
    }
    if (a === "toggle-pat") {
      const p = state.patients.find(x => x.id == id);
      await api("/patients/" + id, { method: "PUT", body: JSON.stringify({ status: p.status==='active'?'inactive':'active' }) });
      await loadAll(); render(); return;
    }
    if (a === "appt-status") {
      await api(`/appointments/${id}/status`, { method: "PUT", body: JSON.stringify({ status: e.currentTarget.dataset.val }) });
      await loadAll(); render(); return;
    }
    if (a === "appt-reschedule") return openReschedule(id);
  } catch (err) { toast(err.message); }
}

function openDoctorForm(d) {
  const isEdit = !!d;
  openModal(`
    <h3>${isEdit ? t("edit") : t("add_doctor")}</h3>
    <form>
      <div class="form-grid">
        <div><label>${t("name")}</label><input name="name" required value="${escapeHTML(d?.name||"")}" /></div>
        <div><label>${t("email")}</label><input name="email" type="email" required value="${escapeHTML(d?.email||"")}" /></div>
        <div><label>${t("specialty")}</label><input name="specialty" value="${escapeHTML(d?.specialty||"")}" /></div>
        <div><label>${t("phone")}</label><input name="phone" value="${escapeHTML(d?.phone||"")}" /></div>
        <div><label>${isEdit ? t("new_password") : t("password")}</label>
          <input name="password" type="password" ${isEdit ? '' : 'required minlength="6"'} /></div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn" data-close>${t("cancel")}</button>
        <button class="btn btn-primary">${t("save")}</button>
      </div>
    </form>
  `, async (data, close) => {
    Object.keys(data).forEach(k => data[k] === "" && delete data[k]);
    if (isEdit) await api("/doctors/" + d.id, { method: "PUT", body: JSON.stringify(data) });
    else await api("/doctors", { method: "POST", body: JSON.stringify(data) });
    close(); await loadAll(); render(); toast("Saved");
  });
}

function openPatientForm(p) {
  const isEdit = !!p;
  openModal(`
    <h3>${isEdit ? t("edit") : t("add_patient")}</h3>
    <form>
      <div class="form-grid">
        <div><label>${t("name")}</label><input name="name" required value="${escapeHTML(p?.name||"")}" /></div>
        <div><label>${t("email")}</label><input name="email" type="email" required value="${escapeHTML(p?.email||"")}" /></div>
        <div><label>${t("age")}</label><input name="age" type="number" min="0" value="${p?.age||0}" /></div>
        <div><label>${t("gender")}</label>
          <select name="gender">
            <option value="">-</option>
            <option ${p?.gender==='Male'?'selected':''}>Male</option>
            <option ${p?.gender==='Female'?'selected':''}>Female</option>
            <option ${p?.gender==='Other'?'selected':''}>Other</option>
          </select></div>
        <div style="grid-column:1/-1"><label>${t("address")}</label><input name="address" value="${escapeHTML(p?.address||"")}" /></div>
        <div><label>${isEdit ? t("new_password") : t("password")}</label>
          <input name="password" type="password" ${isEdit ? '' : 'required minlength="6"'} /></div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn" data-close>${t("cancel")}</button>
        <button class="btn btn-primary">${t("save")}</button>
      </div>
    </form>
  `, async (data, close) => {
    Object.keys(data).forEach(k => data[k] === "" && delete data[k]);
    if (isEdit) await api("/patients/" + p.id, { method: "PUT", body: JSON.stringify(data) });
    else await api("/patients", { method: "POST", body: JSON.stringify(data) });
    close(); await loadAll(); render(); toast("Saved");
  });
}

function openReschedule(id) {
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
    close(); await loadAll(); render(); toast("Saved");
  });
}
