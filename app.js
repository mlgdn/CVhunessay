// --- Utilities ---
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const STORAGE_KEYS = {
  users: "cvhunt.users",
  session: "cvhunt.session",
  cv: "cvhunt.cv",
  analytics: "cvhunt.analytics",
};

const DEMO_PROFILES = [
  { name: "Alice Martin", title: "Développeuse Front-end", skills: ["React","TypeScript","UX"], summary: "Passionnée par l'UI et l'accessibilité.", exp: ["Startup X — Front-end — 2023-2025"] },
  { name: "Benoît Dupont", title: "Data Analyst", skills: ["Python","SQL","Pandas"], summary: "Pilotage KPI & dataviz.", exp: ["Groupe Y — Analyst — 2022-2025"] },
  { name: "Chloé Bernard", title: "Product Designer", skills: ["Figma","Design System","Prototypage"], summary: "Design orienté business impact.", exp: ["Studio Z — Designer — 2021-2025"] },
  { name: "David Leroy", title: "DevOps Engineer", skills: ["AWS","Docker","CI/CD"], summary: "Automatisation et fiabilité.", exp: ["Cloud A — DevOps — 2020-2025"] },
];

// --- Session helpers (simulated) ---
function getUsers() { return JSON.parse(localStorage.getItem(STORAGE_KEYS.users) || "{}"); }
function setUsers(u) { localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(u)); }
function getSession() { return JSON.parse(localStorage.getItem(STORAGE_KEYS.session) || "null"); }
function setSession(s) { localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(s)); }
function clearSession() { localStorage.removeItem(STORAGE_KEYS.session); }

function showToast(msg) {
  const el = $("#authMessage");
  el.textContent = msg;
  el.style.display = "block";
  setTimeout(()=> el.style.display = "none", 3000);
}

// --- Auth (simulated) ---
function signup(e){
  e.preventDefault();
  const email = $("#signupEmail").value.trim().toLowerCase();
  const password = $("#signupPassword").value;
  const role = ($("input[name='role']:checked") || {}).value || "free";

  const users = getUsers();
  if (users[email]) {
    showToast("Un compte existe déjà avec cet email. Essayez de vous connecter.");
    return;
  }
  users[email] = { email, password, role };
  setUsers(users);
  setSession({ email, role });
  showToast(`Bienvenue sur CVHunt ! Compte créé (${role.toUpperCase()}).`);
  renderUI();
}

function login(e){
  e.preventDefault();
  const email = $("#loginEmail").value.trim().toLowerCase();
  const password = $("#loginPassword").value;
  const users = getUsers();
  const u = users[email];
  if (!u || u.password !== password) {
    showToast("Identifiants invalides (simulation).");
    return;
  }
  setSession({ email: u.email, role: u.role });
  showToast(`Connecté en tant que ${u.role.toUpperCase()}.`);
  renderUI();
}

function logout(){
  clearSession();
  showToast("Vous êtes déconnecté.");
  renderUI();
}

// --- CV data ---
function getCV(){ return JSON.parse(localStorage.getItem(STORAGE_KEYS.cv) || "{}"); }
function setCV(cv){ localStorage.setItem(STORAGE_KEYS.cv, JSON.stringify(cv)); }

function saveCV(e){
  e.preventDefault();
  const session = getSession();
  if (!session) { showToast("Connectez-vous pour sauvegarder votre CV."); return; }

  const data = {
    name: $("#cvName").value.trim(),
    title: $("#cvTitle").value.trim(),
    summary: $("#cvSummary").value.trim(),
    skills: $("#cvSkills").value.split(",").map(s=>s.trim()).filter(Boolean),
    exp: $("#cvExperience").value.split(";").map(s=>s.trim()).filter(Boolean),
    theme: $("#cvTheme")?.value || "light",
    font: $("#cvFont")?.value || "system-ui",
  };
  const all = getCV();
  all[session.email] = data;
  setCV(all);
  showToast("CV sauvegardé localement.");
  renderCVPreview();
}

// --- Analytics (simulated, Premium only) ---
function getAnalytics(){ return JSON.parse(localStorage.getItem(STORAGE_KEYS.analytics) || "{}"); }
function setAnalytics(a){ localStorage.setItem(STORAGE_KEYS.analytics, JSON.stringify(a)); }

function ensureAnalytics(email){
  const all = getAnalytics();
  if (!all[email]) all[email] = { views: 0, viewers: [] };
  setAnalytics(all);
  return all[email];
}

function simulateView(){
  const s = getSession();
  if (!s) return;
  const a = getAnalytics();
  const entry = ensureAnalytics(s.email);
  const fakeNames = ["Recruteur A", "Recruteur B", "Headhunter C", "Sourcer D", "Talent E"];
  const name = fakeNames[Math.floor(Math.random()*fakeNames.length)];
  entry.views += 1;
  entry.viewers.push({ name, at: new Date().toISOString() });
  a[s.email] = entry;
  setAnalytics(a);
  renderAnalytics();
}

// --- Pro Search (mock) ---
let filtered = DEMO_PROFILES;
function renderSearch(){
  const q = ($("#searchInput").value || "").toLowerCase();
  filtered = DEMO_PROFILES.filter(p => 
    p.name.toLowerCase().includes(q) ||
    p.title.toLowerCase().includes(q) ||
    p.summary.toLowerCase().includes(q) ||
    p.skills.join(" ").toLowerCase().includes(q)
  );
  const root = $("#searchResults");
  root.innerHTML = "";
  filtered.forEach(p => {
    const el = document.createElement("div");
    el.className = "cv-card";
    el.innerHTML = `
      <h4>${p.name}</h4>
      <div class="cv-meta">${p.title}</div>
      <p>${p.summary}</p>
      <div class="cv-meta">Compétences : ${p.skills.join(", ")}</div>
      <details><summary>Expériences</summary><ul>${p.exp.map(x=>`<li>${x}</li>`).join("")}</ul></details>
      <button class="btn small" aria-label="Voir le CV de ${p.name}">Voir le CV</button>
    `;
    root.appendChild(el);
  });
}

// --- UI Rendering ---
function renderUI(){
  const year = new Date().getFullYear();
  $("#year").textContent = year;

  const session = getSession();
  $("#logoutBtn").style.display = session ? "inline-flex" : "none";
  $("#logoutBtn").onclick = logout;

  // Premium options & analytics only for premium
  const premium = session?.role === "premium";
  const pro = session?.role === "pro";

  $("#premiumOptions").hidden = !premium;
  $("#analytics").hidden = !premium;

  // Pro search gate
  $("#proGate").style.display = pro ? "none" : "block";
  $("#proSearch").hidden = !pro;

  // Load CV if exists
  const all = getCV();
  const mine = session ? all[session.email] : null;
  $("#cvName").value = mine?.name || "";
  $("#cvTitle").value = mine?.title || "";
  $("#cvSummary").value = mine?.summary || "";
  $("#cvSkills").value = mine?.skills?.join(", ") || "";
  $("#cvExperience").value = mine?.exp?.join("; ") || "";
  if (premium){
    $("#cvTheme").value = mine?.theme || "light";
    $("#cvFont").value = mine?.font || "system-ui";
  }
  renderCVPreview();
  renderAnalytics();
  renderSearch();
}

function renderCVPreview(){
  const session = getSession();
  const premium = session?.role === "premium";
  const all = getCV();
  const mine = session ? all[session.email] : null;

  const container = $("#cvPreview");
  container.innerHTML = "";

  if (!session){
    container.innerHTML = `<p class="hint">Connectez-vous pour créer et prévisualiser votre CV.</p>`;
    return;
  }
  if (!mine){
    container.innerHTML = `<p class="hint">Aucun CV sauvegardé pour l'instant. Remplissez le formulaire à gauche puis cliquez sur « Sauvegarder ».</p>`;
    return;
  }

  // Theme & font (premium only)
  const themeClass = premium ? `theme-${mine.theme}` : "theme-basic";
  const fontStyle = premium ? `font-family:${mine.font}` : "";

  const wrap = document.createElement("article");
  wrap.className = `cv-card ${themeClass}`;
  wrap.style = fontStyle;

  const skills = (mine.skills || []).map(s => `<span class="tag">${s}</span>`).join(" ");
  const exps = (mine.exp || []).map(e => `<li>${e}</li>`).join("");

  wrap.innerHTML = `
    <header>
      <h2>${mine.name || "Votre nom"}</h2>
      <div class="cv-meta">${mine.title || ""}</div>
    </header>
    <p>${mine.summary || ""}</p>
    <h4>Compétences</h4>
    <p>${skills || "—"}</p>
    <h4>Expériences</h4>
    <ul>${exps || "<li>—</li>"}</ul>
  `;
  container.appendChild(wrap);
}

function renderAnalytics(){
  const session = getSession();
  if (!session || session.role !== "premium") return;
  const a = getAnalytics()[session.email] || { views: 0, viewers: [] };
  $("#viewCount").textContent = a.views;
  $("#viewerCount").textContent = a.viewers.length;
  const list = $("#viewerList");
  list.innerHTML = "";
  a.viewers.slice().reverse().forEach(v => {
    const li = document.createElement("li");
    const date = new Date(v.at).toLocaleString();
    li.textContent = `${v.name} — ${date}`;
    list.appendChild(li);
  });
}

window.addEventListener("hashchange", ()=> {
  const id = location.hash.slice(1);
  if (id) document.querySelector(id) ?.scrollIntoView({behavior:"smooth"});
});
window.addEventListener("DOMContentLoaded", renderUI);
