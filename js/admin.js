// ===== বাতিঘর — Admin Panel =====
import { app, db, esc, formatDate, fetchList, fetchDoc, uploadToCloudinary, applyLogo, ABOUT_SECTIONS } from "./app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, doc, addDoc, setDoc, updateDoc, deleteDoc, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const auth = getAuth(app);
const $ = id => document.getElementById(id);

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}

async function busy(btn, fn) {
  const old = btn.textContent;
  btn.disabled = true; btn.textContent = "অপেক্ষা করুন...";
  try { await fn(); } catch (e) { console.error(e); toast("❌ " + (e.message || "ত্রুটি হয়েছে")); }
  finally { btn.disabled = false; btn.textContent = old; }
}

// ---------- Auth ----------
onAuthStateChanged(auth, user => {
  $("auth-loading").classList.add("hidden");
  $("login-view").classList.toggle("hidden", !!user);
  $("dash-view").classList.toggle("hidden", !user);
  if (user) { $("admin-email").textContent = user.email; initDashboard(); }
});

$("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  $("login-error").textContent = "";
  try { await signInWithEmailAndPassword(auth, $("login-email").value, $("login-pass").value); }
  catch { $("login-error").textContent = "ইমেইল বা পাসওয়ার্ড সঠিক নয়।"; }
});
$("logout").addEventListener("click", () => signOut(auth));

// ---------- Sidebar ----------
document.querySelectorAll(".admin-side button").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".admin-side button").forEach(x => x.classList.toggle("active", x === b));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("hidden", p.id !== "panel-" + b.dataset.panel));
}));

let started = false;
function initDashboard() {
  if (started) return; started = true;
  loadPosts(); loadAbout(); loadLogoPanel(); loadGallery();
  PEOPLE.forEach(setupPeople);
}

// ---------- Posts ----------
async function loadPosts() {
  const list = await fetchList("posts", "createdAt", "desc");
  $("posts-list").innerHTML = list.length ? list.map(p => `
    <div class="admin-list-item"><div class="info"><strong>${esc(p.title)}</strong><br>
      <small style="color:var(--muted)">${formatDate(p.createdAt)}</small></div>
      <div class="actions">
        <button class="btn btn-outline btn-sm" data-edit="${p.id}">সম্পাদনা</button>
        <button class="btn btn-danger btn-sm" data-del="${p.id}">মুছুন</button>
      </div></div>`).join("") : `<p class="empty">কোনো লেখা নেই।</p>`;
  $("posts-list").querySelectorAll("[data-edit]").forEach(b => b.onclick = () => {
    const p = list.find(x => x.id === b.dataset.edit);
    $("post-id").value = p.id; $("post-title").value = p.title;
    $("post-category").value = p.category || ""; $("post-body").value = p.body;
    $("post-form-title").textContent = "লেখা সম্পাদনা করুন";
    $("post-cancel").classList.remove("hidden");
    $("post-form").scrollIntoView({ behavior: "smooth" });
  });
  $("posts-list").querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
    if (!confirm("লেখাটি স্থায়ীভাবে মুছে ফেলবেন?")) return;
    await deleteDoc(doc(db, "posts", b.dataset.del)); toast("✅ মুছে ফেলা হয়েছে"); loadPosts();
  });
}
function resetPostForm() {
  $("post-form").reset(); $("post-id").value = "";
  $("post-form-title").textContent = "নতুন লেখা লিখুন";
  $("post-cancel").classList.add("hidden");
}
$("post-cancel").onclick = resetPostForm;
$("post-form").addEventListener("submit", e => {
  e.preventDefault();
  busy(e.submitter, async () => {
    const data = { title: $("post-title").value.trim(), category: $("post-category").value.trim(), body: $("post-body").value.trim() };
    const id = $("post-id").value;
    if (id) await updateDoc(doc(db, "posts", id), { ...data, updatedAt: serverTimestamp() });
    else await addDoc(collection(db, "posts"), { ...data, createdAt: serverTimestamp() });
    toast("✅ লেখা সংরক্ষিত হয়েছে"); resetPostForm(); loadPosts();
  });
});

// ---------- About ----------
async function loadAbout() {
  const d = await fetchDoc("pages", "about") || {};
  $("about-fields").innerHTML = ABOUT_SECTIONS.map(([k, t]) =>
    `<label>${t}</label><textarea id="about-${k}">${esc(d[k] || "")}</textarea>`).join("");
}
$("about-form").addEventListener("submit", e => {
  e.preventDefault();
  busy(e.submitter, async () => {
    const data = Object.fromEntries(ABOUT_SECTIONS.map(([k]) => [k, $("about-" + k).value.trim()]));
    await setDoc(doc(db, "pages", "about"), data);
    toast("✅ \"আমাদের কথা\" সংরক্ষিত হয়েছে");
  });
});

// ---------- Logo ----------
async function loadLogoPanel() {
  const s = await fetchDoc("settings", "site");
  applyLogo(s?.logoUrl || "");
}
$("logo-upload").onclick = e => busy(e.target, async () => {
  const f = $("logo-file").files[0];
  if (!f) throw new Error("আগে একটি ছবি নির্বাচন করুন");
  const url = await uploadToCloudinary(f);
  await setDoc(doc(db, "settings", "site"), { logoUrl: url }, { merge: true });
  applyLogo(url); $("logo-file").value = ""; toast("✅ লোগো আপডেট হয়েছে");
});
$("logo-remove").onclick = e => {
  if (!confirm("লোগো সরিয়ে ফেলবেন?")) return;
  busy(e.target, async () => {
    await setDoc(doc(db, "settings", "site"), { logoUrl: "" }, { merge: true });
    applyLogo(""); toast("✅ লোগো সরানো হয়েছে");
  });
};

// ---------- Gallery ----------
async function loadGallery() {
  const list = await fetchList("gallery", "createdAt", "desc");
  $("gallery-list").innerHTML = list.length ? list.map(g => `
    <div class="admin-list-item"><img src="${esc(g.url)}" alt="">
      <div class="info"><strong>${esc(g.caption)}</strong><br><small>${formatDate(g.date)}</small></div>
      <button class="btn btn-danger btn-sm" data-del="${g.id}">মুছুন</button></div>`).join("")
    : `<p class="empty">কোনো ছবি নেই।</p>`;
  $("gallery-list").querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
    if (!confirm("ছবিটি গ্যালারি থেকে মুছে ফেলবেন?")) return;
    await deleteDoc(doc(db, "gallery", b.dataset.del)); toast("✅ মুছে ফেলা হয়েছে"); loadGallery();
  });
}
$("gallery-form").addEventListener("submit", e => {
  e.preventDefault();
  busy(e.submitter, async () => {
    const url = await uploadToCloudinary($("gallery-file").files[0]);
    await addDoc(collection(db, "gallery"), {
      url, caption: $("gallery-caption").value.trim(), date: $("gallery-date").value || "", createdAt: serverTimestamp()
    });
    $("gallery-form").reset(); toast("✅ ছবি যোগ হয়েছে"); loadGallery();
  });
});

// ---------- People (advisors / committee / members) ----------
const PEOPLE = [
  { col: "advisors", title: "উপদেষ্টা", photo: true,
    fields: [["name", "নাম", true], ["designation", "পদবি / পরিচয়", true], ["role", "সংক্ষিপ্ত পরিচিতি (ঐচ্ছিক)"]] },
  { col: "committee", title: "কমিটি সদস্য", photo: true,
    fields: [["name", "নাম", true], ["designation", "পদবি (যেমন: সভাপতি)", true], ["role", "দায়িত্ব / ভূমিকা (ঐচ্ছিক)"]] },
  { col: "members", title: "সাধারণ সদস্য", photo: false,
    fields: [["name", "নাম", true], ["info", "পরিচিতি / পেশা"], ["address", "ঠিকানা"]] }
];

function setupPeople(cfg) {
  const p = $("panel-" + cfg.col), k = cfg.col;
  p.innerHTML = `
    <div class="card"><h2 id="${k}-ftitle">নতুন ${cfg.title} যোগ করুন</h2>
      <form id="${k}-form"><input type="hidden" id="${k}-id">
        <div class="form-row">
          ${cfg.fields.map(([f, l, r]) => `<div><label>${l}</label><input id="${k}-${f}" ${r ? "required" : ""}></div>`).join("")}
          <div><label>ক্রম (ছোট সংখ্যা আগে দেখাবে)</label><input type="number" id="${k}-order" value="0"></div>
          ${cfg.photo ? `<div><label>ছবি (ঐচ্ছিক)</label><input type="file" id="${k}-photo" accept="image/*"></div>` : ""}
        </div>
        <div class="actions" style="margin-top:14px"><button class="btn">সংরক্ষণ করুন</button>
          <button type="button" id="${k}-cancel" class="btn btn-outline hidden">বাতিল</button></div>
      </form></div>
    <div class="card" style="margin-top:20px"><h2>${cfg.title} তালিকা</h2><div id="${k}-list"></div></div>`;

  const reset = () => {
    $(`${k}-form`).reset(); $(`${k}-id`).value = ""; $(`${k}-order`).value = 0;
    $(`${k}-ftitle`).textContent = `নতুন ${cfg.title} যোগ করুন`; $(`${k}-cancel`).classList.add("hidden");
  };
  $(`${k}-cancel`).onclick = reset;

  let list = [];
  const load = async () => {
    list = await fetchList(k);
    $(`${k}-list`).innerHTML = list.length ? list.map(x => `
      <div class="admin-list-item">${cfg.photo && x.photo ? `<img src="${esc(x.photo)}" alt="">` : ""}
        <div class="info"><strong>${esc(x.name)}</strong><br><small>${esc(x.designation || x.info || "")}</small></div>
        <div class="actions"><button class="btn btn-outline btn-sm" data-edit="${x.id}">সম্পাদনা</button>
          <button class="btn btn-danger btn-sm" data-del="${x.id}">মুছুন</button></div></div>`).join("")
      : `<p class="empty">তালিকা খালি।</p>`;
    $(`${k}-list`).querySelectorAll("[data-edit]").forEach(b => b.onclick = () => {
      const x = list.find(i => i.id === b.dataset.edit);
      $(`${k}-id`).value = x.id; $(`${k}-order`).value = x.order ?? 0;
      cfg.fields.forEach(([f]) => $(`${k}-${f}`).value = x[f] || "");
      $(`${k}-ftitle`).textContent = `${cfg.title} সম্পাদনা করুন`; $(`${k}-cancel`).classList.remove("hidden");
      $(`${k}-form`).scrollIntoView({ behavior: "smooth" });
    });
    $(`${k}-list`).querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
      if (!confirm("এই তথ্য মুছে ফেলবেন?")) return;
      await deleteDoc(doc(db, k, b.dataset.del)); toast("✅ মুছে ফেলা হয়েছে"); load();
    });
  };

  $(`${k}-form`).addEventListener("submit", e => {
    e.preventDefault();
    busy(e.submitter, async () => {
      const data = Object.fromEntries(cfg.fields.map(([f]) => [f, $(`${k}-${f}`).value.trim()]));
      data.order = Number($(`${k}-order`).value) || 0;
      const file = cfg.photo && $(`${k}-photo`).files[0];
      if (file) data.photo = await uploadToCloudinary(file);
      const id = $(`${k}-id`).value;
      if (id) await updateDoc(doc(db, k, id), data);
      else await addDoc(collection(db, k), data);
      toast("✅ সংরক্ষিত হয়েছে"); reset(); load();
    });
  });
  load();
}
