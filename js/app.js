// ===== বাতিঘর — Shared App Script =====
// Firebase v10 (modular) via CDN
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, query, orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ⚠️ ধাপ ১: আপনার Firebase কনফিগ এখানে বসান (README.md দেখুন)
export const firebaseConfig = {
  apiKey: "AIzaSyC7JpXEKL5MPartP9-dE32OJYIpKjQybJM",
  authDomain: "batighor-67826.firebaseapp.com",
  projectId: "batighor-67826",
  storageBucket: "batighor-67826.firebasestorage.app",
  messagingSenderId: "953392580935",
  appId: "1:953392580935:web:d85a4b21ed34ca645c6462"
};

// ⚠️ ধাপ ২: আপনার Cloudinary তথ্য এখানে বসান
export const CLOUDINARY_CLOUD_NAME = "YOUR_CLOUD_NAME";
export const CLOUDINARY_UPLOAD_PRESET = "YOUR_UNSIGNED_PRESET";

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// ---------- Helpers ----------
export function esc(str = "") {
  return String(str).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const bnDigits = "০১২৩৪৫৬৭৮৯";
export const toBn = s => String(s).replace(/\d/g, d => bnDigits[d]);

export function formatDate(value) {
  if (!value) return "";
  const d = value.toDate ? value.toDate() : new Date(value);
  if (isNaN(d)) return esc(value);
  return d.toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" });
}

export async function fetchList(name, field = "order", dir = "asc") {
  const snap = await getDocs(query(collection(db, name), orderBy(field, dir)));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function fetchDoc(col, id) {
  const snap = await getDoc(doc(db, col, id));
  return snap.exists() ? snap.data() : null;
}

export async function uploadToCloudinary(file) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, { method: "POST", body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || "আপলোড ব্যর্থ হয়েছে");
  return data.secure_url;
}

const initials = name => esc((name || "?").trim().charAt(0));
const avatar = p => p.photo
  ? `<img class="avatar" src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy">`
  : `<div class="avatar">${initials(p.name)}</div>`;

// ---------- Shared layout (navbar + footer) ----------
const NAV = [
  ["index.html", "প্রচ্ছদ"],
  ["about.html", "আমাদের কথা"],
  ["gallery.html", "গ্যালারি"],
  ["advisors.html", "উপদেষ্টামণ্ডলী"],
  ["committee.html", "কমিটি ও সদস্য"],
  ["admin.html", "অ্যাডমিন"]
];

const logoSlot = () => `<span class="logo-slot" data-logo><span class="logo-fallback">বাতিঘর</span></span>`;

function renderLayout() {
  const current = location.pathname.split("/").pop() || "index.html";
  const header = document.getElementById("site-header");
  if (header) header.innerHTML = `
    <nav class="navbar"><div class="container nav-inner">
      <a href="index.html" class="brand">${logoSlot()}<span>বাতিঘর</span></a>
      <button class="menu-toggle" aria-label="মেনু">☰</button>
      <ul class="nav-links">
        ${NAV.map(([h, t]) => `<li><a href="${h}" class="${current === h ? "active" : ""}">${t}</a></li>`).join("")}
      </ul>
    </div></nav>`;
  const footer = document.getElementById("site-footer");
  if (footer) footer.innerHTML = `
    <footer class="footer"><div class="container">
      <div class="footer-inner">
        <div>
          <a href="index.html" class="brand">${logoSlot()}<span>বাতিঘর</span></a>
          <p style="max-width:340px;margin-top:10px">আলো ছড়াই, পথ দেখাই — একসাথে গড়ি আলোকিত সমাজ।</p>
        </div>
        <ul>${NAV.slice(0, 5).map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join("")}</ul>
      </div>
      <p class="copy">© ${toBn(new Date().getFullYear())} বাতিঘর — সর্বস্বত্ব সংরক্ষিত</p>
    </div></footer>`;

  const toggle = document.querySelector(".menu-toggle");
  toggle?.addEventListener("click", () => document.querySelector(".nav-links").classList.toggle("open"));
}

export function applyLogo(url) {
  document.querySelectorAll("[data-logo]").forEach(slot => {
    slot.innerHTML = url
      ? `<img src="${esc(url)}" alt="বাতিঘর লোগো">`
      : `<span class="logo-fallback">বাতিঘর</span>`;
  });
}

async function loadLogo() {
  try {
    const s = await fetchDoc("settings", "site");
    if (s?.logoUrl) applyLogo(s.logoUrl);
  } catch (e) { console.warn("লোগো লোড হয়নি", e); }
}

// ---------- Page renderers ----------
async function renderHome() {
  const box = document.getElementById("posts");
  try {
    const posts = await fetchList("posts", "createdAt", "desc");
    if (!posts.length) { box.innerHTML = `<p class="empty">এখনো কোনো লেখা প্রকাশিত হয়নি।</p>`; return; }
    box.innerHTML = posts.map(p => `
      <article class="card post">
        <h3>${esc(p.title)}</h3>
        <div class="meta">🗓️ ${formatDate(p.createdAt)}${p.category ? " · " + esc(p.category) : ""}</div>
        <div class="body ${p.body?.length > 600 ? "collapsed" : ""}">${esc(p.body)}</div>
        ${p.body?.length > 600 ? `<button class="btn btn-outline btn-sm read-more" style="margin-top:10px">পুরোটা পড়ুন</button>` : ""}
      </article>`).join("");
    box.querySelectorAll(".read-more").forEach(b => b.addEventListener("click", () => {
      const body = b.previousElementSibling;
      body.classList.toggle("collapsed");
      b.textContent = body.classList.contains("collapsed") ? "পুরোটা পড়ুন" : "সংক্ষেপ করুন";
    }));
  } catch (e) { box.innerHTML = `<p class="empty">লেখা লোড করা যায়নি।</p>`; console.error(e); }
}

async function renderGallery() {
  const box = document.getElementById("gallery");
  try {
    const items = await fetchList("gallery", "createdAt", "desc");
    if (!items.length) { box.innerHTML = `<p class="empty">গ্যালারিতে এখনো কোনো ছবি নেই।</p>`; return; }
    box.innerHTML = items.map((g, i) => `
      <div class="card gallery-item" data-i="${i}">
        <img src="${esc(g.url)}" alt="${esc(g.caption)}" loading="lazy">
        <div class="cap"><strong>${esc(g.caption)}</strong><br><small>${formatDate(g.date)}</small></div>
      </div>`).join("");
    const lb = document.getElementById("lightbox");
    box.querySelectorAll(".gallery-item").forEach(el => el.addEventListener("click", () => {
      const g = items[el.dataset.i];
      lb.querySelector("img").src = g.url;
      lb.querySelector(".lb-cap").innerHTML = `${esc(g.caption)}<br><small>${formatDate(g.date)}</small>`;
      lb.classList.remove("hidden");
    }));
    const close = () => lb.classList.add("hidden");
    lb.addEventListener("click", e => { if (e.target === lb || e.target.classList.contains("lb-close")) close(); });
    document.addEventListener("keydown", e => e.key === "Escape" && close());
  } catch (e) { box.innerHTML = `<p class="empty">গ্যালারি লোড করা যায়নি।</p>`; console.error(e); }
}

function peopleCards(list) {
  return list.map(p => `
    <div class="card person-card">
      ${avatar(p)}
      <h3>${esc(p.name)}</h3>
      <div class="designation">${esc(p.designation)}</div>
      ${p.role ? `<div class="role">${esc(p.role)}</div>` : ""}
    </div>`).join("");
}

async function renderAdvisors() {
  const box = document.getElementById("advisors");
  try {
    const list = await fetchList("advisors");
    box.innerHTML = list.length ? peopleCards(list) : `<p class="empty">উপদেষ্টাদের তালিকা শীঘ্রই আসছে।</p>`;
  } catch (e) { box.innerHTML = `<p class="empty">তথ্য লোড করা যায়নি।</p>`; console.error(e); }
}

async function renderCommittee() {
  const execBox = document.getElementById("committee");
  const tbody = document.getElementById("members-body");
  document.querySelectorAll(".tab-btn").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("hidden", p.id !== btn.dataset.tab));
  }));
  try {
    const [exec, members] = await Promise.all([fetchList("committee"), fetchList("members")]);
    execBox.innerHTML = exec.length ? peopleCards(exec) : `<p class="empty">কমিটির তথ্য শীঘ্রই আসছে।</p>`;
    const draw = (q = "") => {
      const f = members.filter(m => [m.name, m.info, m.address].join(" ").toLowerCase().includes(q.toLowerCase()));
      tbody.innerHTML = f.length
        ? f.map((m, i) => `<tr><td>${toBn(i + 1)}</td><td>${esc(m.name)}</td><td>${esc(m.info || "")}</td><td>${esc(m.address || "")}</td></tr>`).join("")
        : `<tr><td colspan="4" class="empty">কোনো সদস্য পাওয়া যায়নি।</td></tr>`;
      document.getElementById("member-count").textContent = `মোট সদস্য: ${toBn(f.length)} জন`;
    };
    draw();
    document.getElementById("member-search").addEventListener("input", e => draw(e.target.value.trim()));
  } catch (e) { execBox.innerHTML = `<p class="empty">তথ্য লোড করা যায়নি।</p>`; console.error(e); }
}

export const ABOUT_SECTIONS = [
  ["origin", "🌱 আমাদের সূচনা"],
  ["mission", "🎯 আমাদের লক্ষ্য (মিশন)"],
  ["vision", "🔭 আমাদের স্বপ্ন (ভিশন)"],
  ["goals", "📌 উদ্দেশ্যসমূহ"],
  ["initiatives", "🤝 সামাজিক উদ্যোগ"]
];

async function renderAbout() {
  const box = document.getElementById("about");
  try {
    const d = await fetchDoc("pages", "about") || {};
    const html = ABOUT_SECTIONS.filter(([k]) => d[k]).map(([k, t]) =>
      `<div class="card about-block"><h2>${t}</h2><p>${esc(d[k])}</p></div>`).join("");
    box.innerHTML = html || `<p class="empty">তথ্য শীঘ্রই যুক্ত করা হবে।</p>`;
  } catch (e) { box.innerHTML = `<p class="empty">তথ্য লোড করা যায়নি।</p>`; console.error(e); }
}

// ---------- Boot ----------
renderLayout();
loadLogo();
const page = document.body.dataset.page;
({ home: renderHome, gallery: renderGallery, advisors: renderAdvisors, committee: renderCommittee, about: renderAbout }[page])?.();
