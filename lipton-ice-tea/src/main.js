import "./style.css";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  flavors,
  markets,
  filterBy,
  categories,
  wrap,
  moods,
  finishes,
  recommend,
  ease,
} from "./catalog.js";

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const icons = {
  play: "M7 4l12 8-12 8Z",
  left: "M20 12H4m7-7-7 7 7 7",
  right: "M4 12h16m-7-7 7 7-7 7",
  up: "M12 20V4m-7 7 7-7 7 7",
  down: "M12 4v16m-7-7 7 7 7-7",
  close: "M5 5l14 14M5 19 19 5",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  sparkles: "M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9zM19 2v6m-3-3h6",
};
for (const icon of all("[data-icon]"))
  icon.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' +
    icons[icon.dataset.icon] +
    '"/></svg>';

const motion = matchMedia("(prefers-reduced-motion: reduce)");
const state = {
  time: 0,
  p: 0,
  x: 0,
  y: 0,
  drag: 0,
  phase: 1,
  intro: 0,
  reduce: motion.matches,
};
const pointer = { x: 0, y: 0 };
if (matchMedia("(pointer:fine)").matches) {
  for (const button of all("header .pill,.arrows button")) {
    const moveX = gsap.quickTo(button, "x", {
      duration: 0.32,
      ease: "power2.out",
    });
    const moveY = gsap.quickTo(button, "y", {
      duration: 0.32,
      ease: "power2.out",
    });
    button.onpointermove = (e) => {
      if (state.reduce) return;
      const rect = button.getBoundingClientRect();
      moveX((e.clientX - rect.left - rect.width / 2) * 0.15);
      moveY((e.clientY - rect.top - rect.height / 2) * 0.15);
    };
    button.onpointerleave = () => {
      moveX(0);
      moveY(0);
    };
  }
}
const duration = (n) => (state.reduce ? 0 : n);
let scene,
  selected = 0,
  wanted = 0,
  changing = false,
  dirty = true;

const intro = $("#intro"),
  story = $("#story"),
  finale = $("#finale");
const catalog = $("#catalog"),
  quiz = $("#quiz");
const img = (name, alt = "") =>
  '<img src="./' + name + '.webp" alt="' + alt + '" draggable="false">';
const buttons = [0, 1, 2, 3, 6];

function label(f) {
  selected = f.id;
  document.documentElement.style.setProperty("--base", f.color);
  document.documentElement.style.setProperty(
    "--accent",
    f.bright ? "#782407" : "#ffea23",
  );
  $(".name strong").textContent = f.ar;
  $(".name span").textContent = f.en;
  $(".copy p").textContent = f.description;
  $(".copy").classList.toggle("long", f.en.length > 15 || f.ar.length > 16);
  $("#count").innerHTML =
    String(selected + 1).padStart(2, "0") +
    "<small>" +
    flavors.length +
    "</small>";
  $("#swatches").innerHTML = (
    buttons.includes(selected) ? buttons : [0, 1, 2, 3, selected]
  )
    .map((i) => {
      const flavor = flavors[i];
      return (
        '<button class="swatch ' +
        (i === selected ? "selected" : "") +
        '" data-flavor="' +
        i +
        '" aria-label="' +
        flavor.ar +
        '" title="' +
        flavor.ar +
        '" aria-pressed="' +
        (i === selected) +
        '">' +
        img("f" + flavor.fruits[0]) +
        "</button>"
      );
    })
    .join("");
  $("#drag").setAttribute("aria-description", f.ar);
  $(".fallback img").src = "./p" + selected + ".webp";
  $(".backdrop").style.backgroundImage = 'url("./w' + f.world + '.webp")';
  if (scene && !state.reduce)
    gsap.fromTo(
      ".name,.copy p",
      { y: 10, opacity: 0.3 },
      { y: 0, opacity: 1, stagger: 0.04, duration: 0.32, overwrite: true },
    );
  scheduleNearby();
  updateStory();
}
let preloadTimer;
function scheduleNearby() {
  clearTimeout(preloadTimer);
  preloadTimer = setTimeout(() => {
    for (const id of [wrap(selected - 1), wrap(selected + 1)]) {
      for (const key of ["p" + id, "w" + flavors[id].world]) {
        const image = new Image();
        image.fetchPriority = "low";
        image.src = "./" + key + ".webp";
      }
    }
  }, 450);
}
function go(fraction) {
  const target =
    (document.documentElement.scrollHeight - innerHeight) * fraction;
  if (lenis && !state.reduce)
    lenis.scrollTo(target, { duration: 1.15, force: true });
  else window.scrollTo(0, target);
}
function choose(index) {
  wanted = wrap(index);
  if (state.p > 0.002) go(0);
  if (!changing) processChoice();
}
async function processChoice() {
  if (wanted === selected || !initialized) return;
  changing = true;
  const target = flavors[wanted];
  try {
    const item = await scene?.load(target);
    if (target.id !== wanted) {
      scene?.settle();
      return;
    }
    if (scene) {
      scene.show(item);
      state.phase = 0;
      rotate(0);
      let swapped = false;
      await new Promise((resolve) => {
        gsap.to(state, {
          phase: 1,
          duration: duration(0.87),
          ease: "power2.inOut",
          onUpdate() {
            if (!swapped && state.phase >= 0.5) {
              label(target);
              swapped = true;
            }
            dirty = true;
          },
          onComplete: resolve,
        });
      });
      scene.settle();
    } else label(target);
  } catch {
    wanted = selected;
    $("#toast").textContent = "تعذّر تحميل النكهة، جرّب مرة ثانية.";
    setTimeout(() => ($("#toast").textContent = ""), 3000);
  } finally {
    changing = false;
    processChoice();
  }
}

const lenis = motion.matches
  ? null
  : new Lenis({
      duration: 1.1,
      smoothWheel: true,
      autoRaf: false,
      prevent: (node) => node.closest("dialog"),
    });
gsap.registerPlugin(ScrollTrigger);
lenis?.on("scroll", ScrollTrigger.update);
let chapter = -1;
function updateStory() {
  const p = state.p,
    f = flavors[selected];
  const key = p < 0.29 ? 0 : p < 0.45 ? 1 : p < 0.595 ? 2 : p < 0.79 ? 3 : 4;
  const lines = [
    ["برودة تشوفها.", f.description],
    [f.bottle ? "لفّ الغطا." : "افتح الانتعاش.", f.ar],
    ["كل شي يطير.", f.en],
    ["صبّها عالثلج.", f.ar],
    ["برّدها على مزاجك.", f.description],
  ];
  if (chapter !== key || story.dataset.id !== String(selected)) {
    story.querySelector("h2").textContent = lines[key][0];
    story.querySelector("p").textContent = lines[key][1];
    story.dataset.id = selected;
    chapter = key;
  }
  story.style.opacity = Math.min(
    ease(0.08, 0.145, p),
    1 - ease(0.85, 0.91, p),
    ...[0.29, 0.45, 0.595, 0.79].map((n) => ease(0, 0.025, Math.abs(p - n))),
  );
}
function lineup() {
  const ids = [
    wrap(selected + 2),
    wrap(selected + 1),
    selected,
    wrap(selected - 1),
    wrap(selected - 2),
  ];
  if (selected === 0) ids.splice(3, 2, 3, 6);
  $("#lineup").innerHTML = ids
    .map((id, i) => {
      const slot = i - 2;
      return (
        '<button data-flavor="' +
        id +
        '" style="--angle:' +
        slot * 10 +
        "deg;--size:" +
        (1 - Math.abs(slot) * 0.14) +
        ";--offset:" +
        Math.abs(slot) * 4 +
        "%;z-index:" +
        (4 - Math.abs(slot)) +
        '">' +
        img("p" + id, flavors[id].ar) +
        "</button>"
      );
    })
    .join("");
}
function scrollFrame(p) {
  state.p = p;
  dirty = true;
  $(".progress").style.transform = "scaleX(" + p + ")";
  intro.hidden = p > 0.09;
  intro.style.opacity = 1 - ease(0, 0.09, p);
  $("#drag").hidden = p > 0.09;
  story.hidden = p < 0.08 || p > 0.91;
  updateStory();
  if (p > 0.81 && $("#lineup").dataset.id !== String(selected)) {
    lineup();
    $("#lineup").dataset.id = selected;
  }
  finale.hidden = p < 0.89;
  const final = ease(0.89, 0.99, p);
  finale.style.opacity = final;
  finale.style.transform = "scale(" + (0.6 + 0.4 * final) + ")";
  $(".back").hidden = p < 0.1;
  for (const item of all("nav [data-go]"))
    item.classList.toggle(
      "active",
      +item.dataset.go === (p < 0.09 ? 0 : p > 0.89 ? 1 : 0.22),
    );
}
ScrollTrigger.create({
  trigger: "#film",
  start: "top top",
  end: "bottom bottom",
  onUpdate: (self) => scrollFrame(self.progress),
  onRefresh: (self) => scrollFrame(self.progress),
});
document.fonts.ready.then(() => ScrollTrigger.refresh());
window.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch" || state.reduce) return;
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = (e.clientY / innerHeight) * 2 - 1;
});
const drag = $("#drag");
let start;
function rotate(n) {
  state.drag = Math.max(-0.38, Math.min(n, 0.38));
  drag.setAttribute("aria-valuenow", Math.round(state.drag * 57.3));
  $(".fallback img").style.transform =
    "translate(-50%,-50%) rotate(" + (12 + state.drag * 10) + "deg)";
  dirty = true;
}
drag.onpointerdown = (e) => {
  start = [e.clientX, state.drag];
  drag.setPointerCapture(e.pointerId);
};
drag.onpointermove = (e) => {
  if (drag.hasPointerCapture(e.pointerId))
    rotate(start[1] + (e.clientX - start[0]) * 0.005);
};
drag.onlostpointercapture = () => {
  start = null;
  if (!state.reduce)
    gsap.to(state, {
      drag: 0,
      duration: 0.65,
      onUpdate: () => rotate(state.drag),
    });
};
function swipe(node, action) {
  let origin;
  node.addEventListener("pointerdown", (e) => {
    origin = [e.clientX, e.clientY];
  });
  node.addEventListener("pointercancel", () => (origin = null));
  node.addEventListener("pointerup", (e) => {
    if (!origin) return;
    const dx = e.clientX - origin[0];
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - origin[1])) {
      action(dx > 0 ? 1 : -1);
      node.addEventListener("click", (e) => e.stopImmediatePropagation(), {
        once: true,
        capture: true,
        signal: AbortSignal.timeout(200),
      });
    }
    origin = null;
  });
}
swipe($(".rail"), (step) => turn(step));
swipe($(".stage"), (step) => {
  if (state.p < 0.075 && !start) choose(wanted + step);
});
let list = flavors,
  cursor = 0;
function renderRail() {
  const offsets =
    list.length > 4
      ? [-2, -1, 0, 1, 2]
      : list.length === 1
        ? [0]
        : list.length === 2
          ? [0, 1]
          : [-1, 0, 1];
  $(".rail").innerHTML = offsets
    .map((slot) => {
      const f = list[wrap(cursor - slot, list.length)];
      return (
        '<button style="--slot:' +
        slot +
        ";--depth:" +
        -Math.abs(slot) * 100 +
        "px;--fade:" +
        (1 - Math.abs(slot) * 0.26) +
        '" data-slot="' +
        slot +
        '" aria-label="' +
        f.ar +
        '">' +
        img("t" + f.id) +
        "</button>"
      );
    })
    .join("");
  const f = list[cursor];
  $(".picked").innerHTML =
    "<b>" +
    f.ar +
    "</b><span><bdi>" +
    f.en +
    "</bdi> · " +
    markets[f.market] +
    (f.id === 6 ? " · إصدار محدود" : "") +
    "</span><p>" +
    f.description +
    "</p>";
  $("select").value = f.id;
  gsap.from(".rail img", {
    duration: duration(0.29),
    y: 10,
    opacity: 0.5,
    stagger: 0.018,
  });
  for (const button of all("[data-turn]")) button.disabled = list.length === 1;
}
function turn(step) {
  cursor = wrap(cursor + step, list.length);
  renderRail();
}
function filter(key, id) {
  list = filterBy(key);
  cursor = Math.max(
    0,
    list.findIndex((f) => f.id === id),
  );
  $(".filters").innerHTML = Object.entries(categories)
    .map(
      ([k, v]) =>
        '<button data-category="' +
        k +
        '" aria-pressed="' +
        (key === k) +
        '">' +
        v +
        "</button>",
    )
    .join("");
  $("select").innerHTML = list
    .map((f) => '<option value="' + f.id + '">' + f.ar + "</option>")
    .join("");
  renderRail();
}
function openDialog(dialog) {
  lenis?.stop();
  dialog.showModal();
  gsap.fromTo(
    dialog,
    { opacity: 0, y: 24 },
    { opacity: 1, y: 0, duration: duration(0.3) },
  );
}
const movie = $("#movie");
$(".watch").onclick = async () => {
  openDialog(movie);
  try {
    await $("video").play();
  } catch (error) {
    if (error.name !== "AbortError") {
      movie.close();
      $("#toast").textContent = "تعذّر تشغيل الفيديو.";
    }
  }
};
for (const d of [catalog, quiz, movie]) {
  d.onclose = () => {
    if (d === movie) $("video").pause();
    lenis?.start();
    dirty = true;
  };
  d.querySelector(".close").onclick = () => d.close();
}
$("select").onchange = (e) => {
  cursor = list.findIndex((f) => f.id === +e.target.value);
  renderRail();
};
function closeAndSelect(dialog, id) {
  dialog.addEventListener("close", () => choose(id), { once: true });
  dialog.close();
}
function pick() {
  closeAndSelect(catalog, list[cursor].id);
}
$("#choose").onclick = pick;
function ask(question, options, respond) {
  $("#quizBody").innerHTML =
    '<h2 id="question">' + question + '</h2><div class="answers"></div>';
  options.forEach((text, i) => {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = () => respond(text, i);
    $(".answers").append(b);
  });
  $(".answers button").focus({ preventScroll: true });
}
function showQuiz() {
  ask("وش نكهة مزاجك؟", Object.keys(moods), (mood) => {
    ask("وكيف تحبّها؟", finishes, (_, finish) => {
      const f = recommend(mood, finish);

      closeAndSelect(quiz, f.id);
      $("#toast").textContent = "نكهة مزاجك · " + f.ar;
      setTimeout(() => ($("#toast").textContent = ""), 2600);
    });
  });
  openDialog(quiz);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if ("go" in d) go(+d.go);
  if ("step" in d) choose(wanted + Number(d.step));
  if ("flavor" in d) choose(+d.flavor);
  if ("open" in d) {
    filter("all", selected);
    openDialog(catalog);
  }
  if ("quiz" in d) showQuiz();
  if ("turn" in d) turn(+d.turn);
  if ("category" in d) {
    filter(d.category, list[cursor].id);
    $(".filters [aria-pressed=true]").focus();
  }
  if ("slot" in d) {
    if (+d.slot) turn(-d.slot);
    else pick();
  }
});
document.addEventListener("keydown", (e) => {
  if (
    e.target instanceof HTMLSelectElement ||
    movie.open ||
    quiz.open ||
    e.altKey ||
    e.ctrlKey
  )
    return;
  const step = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
  if (!step) return;
  e.preventDefault();
  if (catalog.open) turn(step);
  else if (e.target === drag) rotate(state.drag - step * 0.1);
  else choose(wanted + step);
});
let initialized = false;
motion.onchange = () => {
  state.reduce = motion.matches;
  dirty = true;
};
window.addEventListener("resize", () => (dirty = true));
gsap.ticker.add((time, dt) => {
  lenis?.raf(time * 1000);
  if (
    !scene ||
    document.hidden ||
    movie.open ||
    catalog.open ||
    quiz.open ||
    (state.reduce && !dirty)
  )
    return;
  state.time = time;
  state.x += (pointer.x - state.x) * 0.07;
  state.y += (pointer.y - state.y) * 0.07;
  scene.frame(state, dt);
  dirty = false;
});
async function boot() {
  label(flavors[0]);
  const mount = $("#mount");
  try {
    const { createScene } = await import("./scene.js");
    scene = await createScene(mount);
    const first = await scene.load(flavors[0]);
    scene.show(first);
    scene.loadGlass();
    state.intro = state.p > 0.01 || state.reduce ? 0 : 1;
    scene.frame(state, 0);
    mount.append(scene.canvas);
    document.body.classList.add("ready");
    gsap.to(state, { intro: 0, duration: duration(1.05), ease: "power3.out" });
  } catch (error) {
    scene = null;
    console.warn("تعذّر عرض WebGL", error);
  }
  initialized = true;
  processChoice();
}
boot();
