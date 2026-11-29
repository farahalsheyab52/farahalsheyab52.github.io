const $ = (id) => document.getElementById(id);
const dialog = $("project-dialog");
const body = $("dialog-body");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let shown = 0;

function make(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function list(values, className) {
  const ul = make("ul", "", className);
  for (const value of values) ul.append(make("li", value));
  return ul;
}

function picture(project, file = project.image, what = "Screenshot of ") {
  const img = make("img");
  img.src = file;
  img.alt = what + project.title;
  return img;
}

// the project as it looks on a phone, inside a phone frame
function deviceFrame(project) {
  const frame = make("div", "", "device");
  frame.append(picture(project, project.mobile, "Mobile view of "));
  return frame;
}

function reveal(tag, className, ...children) {
  const el = make(tag, "", (className + " reveal").trim());
  el.append(...children);
  return el;
}

/* ---------- black and beige (default) or light beige ---------- */
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $("theme").setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
}
let savedTheme = "dark";
try { savedTheme = localStorage.getItem("mode") || savedTheme; } catch { /* storage may be blocked */ }
setTheme(savedTheme === "light" ? "light" : "dark");
$("theme").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
  try { localStorage.setItem("mode", next); } catch { /* not remembered */ }
});

/* ---------- content (edited in /admin) ---------- */
let site = window.SITE;
if (location.search === "?preview") {
  try {
    site = JSON.parse(localStorage.getItem("cms-preview")) || site;
    document.body.insertAdjacentHTML("beforeend", '<p class="preview-note">Preview. Not saved yet.</p>');
  } catch { /* show the saved content */ }
}
const projects = site.projects;
const total = projects.length;

// buttons that open the linked projects
function proof(ids, suffix = "") {
  const box = make("div", "", "proof");
  for (const id of ids) {
    const i = projects.findIndex((project) => project.id === id);
    if (i < 0) continue;
    const button = make("button", projects[i].short + suffix);
    button.type = "button";
    button.addEventListener("click", () => openProject(i));
    box.append(button);
  }
  return box;
}

const fullName = site.name.first + " " + site.name.last;
const initials = (site.name.first[0] || "") + (site.name.last[0] || "");
document.title = site.name.short + " | Software Engineering";
$("logo").textContent = initials;
$("foot-logo").textContent = initials;
$("first-name").textContent = site.name.first;
$("last-name").textContent = site.name.last;
$("footer-name").textContent = fullName;
$("about-name").textContent = fullName;
$("about-role").textContent = site.role;
$("about-text").textContent = site.about;
$("intro").textContent = site.about.split(". ")[0].replace(/\.?$/, ".");
$("projects-intro").textContent = site.projectsIntro;
$("location").textContent = site.location || "";
$("location").parentElement.hidden = !site.location;
$("contact-location").textContent = site.location || "";
$("contact-location").parentElement.hidden = !site.location;

if (site.photo) {
  const img = make("img");
  img.src = site.photo;
  img.alt = fullName;
  $("face").append(img);
} else $("face").textContent = initials;

for (const fact of site.facts) $("facts").append(reveal("div", "", make("dt", fact.label), make("dd", fact.value)));

for (const skill of site.skills) {
  const card = reveal("article", "skill", make("h4", skill.title), make("p", skill.text));
  if (skill.projects.length) card.append(proof(skill.projects));
  $("skill-cards").append(card);
}

for (const step of site.experience) {
  const item = reveal("li", "", make("p", step.label, "label"), make("h3", step.title), make("p", step.text));
  if (step.points.length) item.append(list(step.points));
  if (step.projects.length) item.append(proof(step.projects, " project"));
  $("timeline").append(item);
}

for (const course of site.courses) $("course-cards").append(reveal("article", "course", make("h4", course.title), make("p", course.place)));

const { email, phone } = site.contact;
const gmail = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(email);
$("email").textContent = email;
$("email").href = gmail;
$("phone").textContent = phone;
$("phone").parentElement.hidden = !phone;
const digits = phone.replace(/[^\d+]/g, "");
$("phone").href = "tel:" + (/^07\d{8}$/.test(digits) ? "+962" + digits.slice(1) : digits);

// the form opens a ready-written Gmail message; the visitor presses send there
$("message-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("from-name").value.trim();
  const link = make("a");
  link.href = gmail +
    "&su=" + encodeURIComponent($("subject").value.trim() || "Message from " + name) +
    "&body=" + encodeURIComponent($("message").value.trim() + "\n\n" + name);
  link.target = "_blank";
  link.rel = "noopener";
  link.click();
});

/* ---------- portfolio ---------- */
const cards = projects.map((project, i) => {
  const card = make("article", "", "work-card");
  const shot = make("div", "", "shot");
  shot.append(picture(project));

  const meta = make("div", "", "meta");
  meta.append(make("small", project.category || "Project"), make("h3", project.title), make("p", project.summary));

  const open = make("button", "", "open"); // covers the whole card
  open.type = "button";
  open.setAttribute("aria-label", "Details of " + project.title);
  open.addEventListener("click", () => openProject(i));

  card.append(shot, meta, open);
  $("work").append(card);
  return card;
});

function show(category) {
  let order = 0;
  cards.forEach((card, i) => {
    card.hidden = category !== "All" && (projects[i].category || "Project") !== category;
    card.classList.remove("pop");
    if (card.hidden) return;
    card.style.setProperty("--order", order++);
    void card.offsetWidth; // restart the animation
    card.classList.add("pop");
  });
  for (const button of $("filters").children) button.setAttribute("aria-pressed", button.textContent === category);
}

for (const category of ["All", ...new Set(projects.map((project) => project.category || "Project"))]) {
  const button = make("button", category);
  button.type = "button";
  button.addEventListener("click", () => show(category));
  $("filters").append(button);
}
show("All");
$("projects").hidden = !total;

/* ---------- details window ---------- */
function fill(i) {
  shown = (i + total) % total;
  const project = projects[shown];
  const title = make("h3", project.title);
  title.id = "dialog-title";

  const columns = make("div", "", "columns");
  for (const [heading, values] of [["What we built", project.work], ["What I learned", project.learned]]) {
    const box = make("div");
    box.append(make("h4", heading), list(values));
    columns.append(box);
  }

  body.replaceChildren(picture(project), title, make("p", project.summary));
  const extra = project.gallery || [];
  if (project.mobile || extra.length) {
    const shots = make("div", "", "shots");
    if (project.mobile) shots.append(deviceFrame(project));
    if (extra.length) {
      const stack = make("div", "", "stack");
      for (const file of extra) stack.append(picture(project, file));
      shots.append(stack);
    }
    body.append(shots);
  }
  body.append(columns, list(project.tech, "tags"));

  if (/^https?:\/\//.test(project.link)) {
    const link = make("a", "Visit website", "button solid");
    link.href = project.link;
    link.target = "_blank";
    link.rel = "noopener";
    body.append(link);
  }
}

function openProject(i) {
  fill(i);
  body.className = "";
  dialog.showModal();
  dialog.scrollTop = 0;
}

function turn(direction) {
  fill(shown + direction);
  body.className = "";
  void body.offsetWidth;
  body.className = direction > 0 ? "from-right" : "from-left";
  dialog.scrollTop = 0;
}

$("dialog-prev").addEventListener("click", () => turn(-1));
$("dialog-next").addEventListener("click", () => turn(1));
$("close-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") turn(-1);
  if (event.key === "ArrowRight") turn(1);
});
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close(); // click outside closes
});

/* ---------- motion ---------- */
// cards in the same group appear one after another
document.querySelectorAll(".facts, .skills, .timeline, .courses").forEach((group) => {
  [...group.children].forEach((child, i) => child.style.setProperty("--order", i % 6));
});

if ("IntersectionObserver" in window) {
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("in");
      seen.unobserve(entry.target);
    }
  }, { threshold: 0.2 });
  document.querySelectorAll(".reveal").forEach((el) => seen.observe(el));
}

// progress line and the highlighted section button
const rail = [...document.querySelectorAll(".rail a")];
function onScroll() {
  const room = document.documentElement.scrollHeight - window.innerHeight;
  $("scroll-bar").style.transform = "scaleX(" + (room > 0 ? window.scrollY / room : 0) + ")";
  let active = rail[0];
  for (const link of rail) {
    const section = document.querySelector(link.getAttribute("href"));
    if (section.getBoundingClientRect().top < window.innerHeight / 2) active = link;
  }
  for (const link of rail) link.classList.toggle("on", link === active);
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();
$("year").textContent = new Date().getFullYear();

// the line under the name types itself, one part after another
(() => {
  const role = $("role");
  const typed = make("span");
  typed.setAttribute("aria-hidden", "true");
  const caret = make("span", "", "caret");
  caret.setAttribute("aria-hidden", "true");
  role.replaceChildren(make("span", site.role, "sr-only"), typed, caret);
  const parts = site.role.split("·").map((part) => part.trim()).filter(Boolean);
  if (calm || !parts.length) {
    typed.textContent = site.role;
    caret.hidden = true;
    return;
  }
  let part = 0;
  let length = 0;
  let erasing = false;
  const tick = () => {
    const text = parts[part];
    length += erasing ? -1 : 1;
    typed.textContent = text.slice(0, length);
    let pause = erasing ? 35 : 75;
    if (!erasing && length >= text.length) {
      if (parts.length === 1) return;
      erasing = true;
      pause = 1700;
    } else if (erasing && length <= 0) {
      erasing = false;
      part = (part + 1) % parts.length;
      pause = 300;
    }
    setTimeout(tick, pause);
  };
  setTimeout(tick, 900);
})();

(() => {
  if (calm) return; // respect "reduce motion"

  // the name arrives letter by letter
  document.querySelector("h1").setAttribute("aria-label", fullName);
  let n = 0;
  for (const el of [$("first-name"), $("last-name")]) {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach((word, i) => {
      const box = make("span", "", "word");
      for (const character of word) {
        const letter = make("span", character, "letter");
        letter.style.setProperty("--n", n++);
        box.append(letter);
      }
      el.append(box, i < words.length - 1 ? " " : "");
    });
  }

  // a soft light follows the pointer over the top of the page
  const hero = $("home");
  const spot = $("spot");
  hero.addEventListener("pointermove", (event) => {
    const box = hero.getBoundingClientRect();
    spot.style.opacity = 1;
    spot.style.transform = "translate(" + (event.clientX - box.left) + "px, " + (event.clientY - box.top) + "px)";
  });
  hero.addEventListener("pointerleave", () => { spot.style.opacity = 0; });
})();
