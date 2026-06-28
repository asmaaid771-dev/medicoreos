// MediCoreOS - Doctor dashboard
const user = requireRole("doctor");
let state = { tab: "appointments", appointments: [], patients: [], rx: [], reports: [] };

document.getElementById("hello").textContent = user ? "Dr. " + user.name : "";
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
    const [appts, patients, rx, reports] = await Promise.all([
      api("/appointments"), api("/patients"),
      api("/prescriptions"), api("/reports"),
    ]);
    state.appointments = appts; state.patients = patients;
    state.rx = rx; state.reports = reports;
  } catch (err) { toast(err.message); }
}

function render() {
  applyTranslations();
  const m = document.getElementById("main");
  if (state.tab === "appointments") m.innerHTML = renderAppts();
  else if (state.tab === "patients") m.innerHTML = renderPatients();
  else if (state.tab === "prescriptions") m.innerHTML = renderRx();
  else if (state.tab === "reports") m.innerHTML = renderReports();
  applyTranslations();
  bind();
}

function renderAppts() {
  const rows = state.appointments.map(a => `
    <tr>
      <td>${escapeHTML(a.patient_name)}</td>
      <td>${escapeHTML(a.date)}</td>
      <td>${escapeHTML(a.time)}</td>
      <td>${escapeHTML(a.reason || "-")}</td>
      <td>${statusBadge(a.status)}</td>
      <td><div class="btn-row">
        <button class="btn btn-sm btn-ok" data-action="status" data-id="${a.id}" data-val="confirmed">${t("confirm")}</button>
        <button class="btn btn-sm btn-danger" data-action="status" data-id="${a.id}" data-val="rejected">${t("reject")}</button>
        <button class="btn btn-sm btn-warn" data-action="reschedule" data-id="${a.id}">${t("reschedule")}</button>
      </div></td>
    </tr>`).join("");
  return `<div class="card">
    <div class="section-head"><h2>${t("appointments")}</h2></div>
    <div class="table-wrap"><table>
      <thead><tr><th>${t("patient")}</th><th>${t("date")}</th><th>${t("time")}</th>
        <th>${t("reason")}</th><th>${t("status")}</th><th>${t("actions")}</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="6" class="empty">${t("no_data")}</td></tr>`}</tbody>
    </table></div>
  </div>`;
}

function renderPatients() {
  const rows = state.patients.map(p => `
    <tr>
      <td>${escapeHTML(p.patient_code)}</td>
      <td>${escapeHTML(p.name)}</td>
      <td>${p.age || "-"}</td>
      <td>${escapeHTML(p.gender || "-")}</td>
      <td>${escapeHTML(p.address || "-")}</td>
      <td><div class="btn-row">
        <button class="btn btn-sm btn-primary" data-action="newrx" data-id="${p.id}" data-name="${escapeHTML(p.name)}">${t("create_prescription")}</button>
        <button class="btn btn-sm btn-accent" data-action="newreport" data-id="${p.id}" data-name="${escapeHTML(p.name)}">${t("create_report")}</button>
      </div></td>
    </tr>`).join("");
  return `<div class="card">
    <div class="section-head"><h2>${t("patients")}</h2></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Code</th><th>${t("name")}</th><th>${t("age")}</th>
        <th>${t("gender")}</th><th>${t("address")}</th><th>${t("actions")}</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="6" class="empty">${t("no_data")}</td></tr>`}</tbody>
    </table></div>
  </div>`;
}

function renderRx() {
  const rows = state.rx.map(r => `
    <tr>
      <td>${escapeHTML(r.patient_name)}</td>
      <td>${escapeHTML(r.medication)}</td>
      <td>${escapeHTML(r.dosage)}</td>
      <td>${escapeHTML(r.instructions || "")}</td>
      <td><div class="btn-row">
        <button class="btn btn-sm" data-action="editrx" data-id="${r.id}">${t("edit")}</button>
        <button class="btn btn-sm btn-danger" data-action="delrx" data-id="${r.id}">${t("delete")}</button>
        <button class="btn btn-sm btn-accent" data-action="printrx" data-id="${r.id}">${t("print")}</button>
      </div></td>
    </tr>`).join("");
  return `<div class="card">
    <div class="section-head">
      <h2>${t("prescriptions")}</h2>
      <button class="btn btn-primary" data-action="newrx">+ ${t("new_prescription")}</button>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>${t("patient")}</th><th>${t("medication")}</th>
        <th>${t("dosage")}</th><th>${t("instructions")}</th><th>${t("actions")}</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="5" class="empty">${t("no_data")}</td></tr>`}</tbody>
    </table></div>
  </div>`;
}

function renderReports() {
  const rows = state.reports.map(r => `
    <tr>
      <td>${escapeHTML(r.patient_name)}</td>
      <td>${escapeHTML(r.title)}</td>
      <td style="white-space:pre-wrap">${escapeHTML(r.content)}</td>
      <td>${(r.created_at || "").slice(0,10)}</td>
    </tr>`).join("");
  return `<div class="card">
    <div class="section-head">
      <h2>${t("reports")}</h2>
      <button class="btn btn-primary" data-action="newreport">+ ${t("new_report")}</button>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>${t("patient")}</th><th>${t("title")}</th>
        <th>${t("content")}</th><th>${t("date")}</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="4" class="empty">${t("no_data")}</td></tr>`}</tbody>
    </table></div>
  </div>`;
}

function bind() {
  document.querySelectorAll("[data-action]").forEach(b => b.addEventListener("click", handle));
}

async function handle(e) {
  const a = e.currentTarget.dataset.action;
  const id = e.currentTarget.dataset.id;
  try {
    if (a === "status") {
      await api(`/appointments/${id}/status`, { method: "PUT", body: JSON.stringify({ status: e.currentTarget.dataset.val }) });
      await loadAll(); render(); return;
    }
    if (a === "reschedule") return openReschedule(id);
    if (a === "newrx") return openRxForm(id);
    if (a === "editrx") return openRxForm(null, state.rx.find(x => x.id == id));
    if (a === "delrx") {
      if (!confirm("Delete prescription?")) return;
      await api("/prescriptions/" + id, { method: "DELETE" });
      await loadAll(); render(); return;
    }
    if (a === "printrx") {
      const rx = state.rx.find(x => x.id == id);
      if (rx) printPrescription(rx);
      return;
    }
    if (a === "newreport") return openReportForm(id);
  } catch (err) { toast(err.message); }
}

function patientOptions(selected) {
  return state.patients.map(p =>
    `<option value="${p.id}" ${p.id==selected?'selected':''}>${escapeHTML(p.name)} (${escapeHTML(p.patient_code)})</option>`
  ).join("");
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
    close(); await loadAll(); render();
  });
}

function openRxForm(patientId, existing) {
  const isEdit = !!existing;
  openModal(`
    <h3>${isEdit ? t("edit") : t("new_prescription")}</h3>
    <form>
      ${isEdit ? "" : `
      <div class="field"><label>${t("patient")}</label>
        <select name="patient_id" required>${patientOptions(patientId)}</select>
      </div>`}
      <div class="form-grid">
        <div><label>${t("medication")}</label><input name="medication" required value="${escapeHTML(existing?.medication||"")}" /></div>
        <div><label>${t("dosage")}</label><input name="dosage" value="${escapeHTML(existing?.dosage||"")}" /></div>
      </div>
      <div class="field" style="margin-top:10px">
        <label>${t("instructions")}</label>
        <textarea name="instructions">${escapeHTML(existing?.instructions||"")}</textarea>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn" data-close>${t("cancel")}</button>
        <button class="btn btn-primary">${t("save")}</button>
      </div>
    </form>
  `, async (data, close) => {
    if (isEdit) await api("/prescriptions/" + existing.id, { method: "PUT", body: JSON.stringify(data) });
    else await api("/prescriptions", { method: "POST", body: JSON.stringify(data) });
    close(); await loadAll(); render();
  });
}

function openReportForm(patientId) {
  openModal(`
    <h3>${t("new_report")}</h3>
    <form>
      <div class="field"><label>${t("patient")}</label>
        <select name="patient_id" required>${patientOptions(patientId)}</select>
      </div>
      <div class="field"><label>${t("title")}</label><input name="title" required /></div>
      <div class="field"><label>${t("content")}</label><textarea name="content" required></textarea></div>
      <div class="modal-actions">
        <button type="button" class="btn" data-close>${t("cancel")}</button>
        <button class="btn btn-primary">${t("save")}</button>
      </div>
    </form>
  `, async (data, close) => {
    await api("/reports", { method: "POST", body: JSON.stringify(data) });
    close(); await loadAll(); render();
  });
}

function printPrescription(rx) {
  const hospital = "MediCoreOS";
  const today = new Date().toLocaleDateString();
  const w = window.open("", "_blank", "width=820,height=900");
  if (!w) { toast("Popup blocked"); return; }
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8" />
<title>Prescription - ${escapeHTML(rx.patient_name)}</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; color:#111; max-width: 720px; margin: 40px auto; padding: 0 30px; }
  header { border-bottom: 3px double #0d9488; padding-bottom: 12px; margin-bottom: 24px; display:flex; justify-content:space-between; align-items:flex-end; }
  header h1 { margin:0; color:#0d9488; font-size: 26px; letter-spacing: 1px; }
  header .meta { text-align:right; font-size: 12px; color:#555; }
  h2 { font-size: 18px; margin: 18px 0 6px; color:#0f766e; border-bottom:1px solid #ddd; padding-bottom:4px; }
  .row { display:flex; justify-content:space-between; margin: 6px 0; font-size: 14px; }
  .label { color:#666; font-weight:600; }
  .rx-block { margin: 24px 0; padding: 16px; border: 1px solid #0d9488; border-radius: 6px; background:#f0fdfa; }
  .rx-block .med { font-size: 20px; font-weight: 700; color:#0f766e; }
  .rx-block .dose { font-size: 15px; margin-top: 4px; }
  .rx-block .ins { margin-top: 12px; white-space: pre-wrap; font-size: 14px; }
  .sign { margin-top: 60px; display:flex; justify-content:space-between; font-size: 13px; }
  .sign div { border-top: 1px solid #333; padding-top: 6px; width: 220px; text-align:center; color:#555; }
  footer { margin-top: 30px; text-align:center; font-size: 11px; color:#888; }
  @media print { body { margin: 0; } }
</style></head><body>
<header>
  <div>
    <h1>℞ ${escapeHTML(hospital)}</h1>
    <div style="font-size:12px;color:#666">Ordonnance Médicale / Medical Prescription</div>
  </div>
  <div class="meta">
    N° ${rx.id}<br/>${escapeHTML(today)}
  </div>
</header>

<h2>Patient</h2>
<div class="row"><span class="label">Nom :</span><span>${escapeHTML(rx.patient_name)}</span></div>

<h2>Médecin</h2>
<div class="row"><span class="label">Dr.</span><span>${escapeHTML(rx.doctor_name)}</span></div>

<div class="rx-block">
  <div class="med">${escapeHTML(rx.medication)}</div>
  <div class="dose"><strong>Posologie :</strong> ${escapeHTML(rx.dosage || "-")}</div>
  <div class="ins"><strong>Instructions :</strong>\n${escapeHTML(rx.instructions || "-")}</div>
</div>

<div class="sign">
  <div>Signature du patient</div>
  <div>Cachet & signature du médecin</div>
</div>

<footer>Document généré par MediCoreOS le ${escapeHTML(today)}</footer>
<script>window.onload = () => { window.print(); };</script>
</body></html>`);
  w.document.close();
}
