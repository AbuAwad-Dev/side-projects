"use client";
import { useLayoutEffect, useRef } from "react";
import { Sun, Sunset, Moon, ChevronDown, Coffee } from "lucide-react";
import { Header, useShop } from "./store";
import { label } from "./catalog";
import type { renderer } from "./light";
type Engine = Awaited<ReturnType<typeof renderer>>;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
export function Clock() {
  const { en, t } = useShop(),
    section = useRef<HTMLElement>(null),
    last = useRef(0);
  useLayoutEffect(() => {
    const root = section.current!,
      get = <T extends HTMLElement = HTMLElement>(s: string) =>
        root.querySelector<T>(s)!;
    const dial = get(".dial"),
      canvas = get<HTMLCanvasElement>("canvas"),
      view = get(".stage"),
      thumb = get(".grab"),
      clock = get(".time"),
      period = get(".period"),
      greeting = get(".hello span");
    const lite = matchMedia("(prefers-reduced-motion: reduce)");
    let engine: Engine | undefined,
      p = last.current,
      w = 0,
      h = 0,
      cx = 0,
      cy = 0,
      d = 0,
      dist = 0,
      raf = 0,
      disposed = false,
      light = false,
      visible = true,
      st: { kill: () => void; refresh: () => void } | undefined;
    let angle = 0,
      drag = -1,
      dragP = 0,
      skip = -1;
    const moved = (y: number) => {
      if (!light && dist && drag === -1) update(clamp(y / dist));
    };
    function draw() {
      raf = 0;
      if (!engine || !visible || document.hidden || !w) return;
      engine.paint(
        p,
        w,
        h,
        cx,
        cy,
        d,
        Math.min(devicePixelRatio, 2, Math.sqrt(2400000 / (w * h))),
      );
      view.classList.add("ready");
    }
    function paint() {
      if (!raf) raf = requestAnimationFrame(draw);
    }
    function update(v: number, force = false) {
      p = clamp(v);
      last.current = p;
      if (!force && p === skip) return;
      skip = p;
      let m = 450 + 900 * p,
        deg = m * 0.5,
        minute = Math.round(m);
      let text = label(minute),
        am = minute < 720;
      const meridian = am ? (en ? "AM" : "ص") : en ? "PM" : "م";
      const state = m < 945 ? "sun" : m < 1140 ? "dusk" : "moon";
      const night = p >= 0.751;
      if (clock.textContent !== text)
        for (let i = 0; i < 5; i++) {
          if (clock.children[i].textContent !== text[i])
            clock.children[i].textContent = text[i];
        }
      if (period.textContent !== meridian) period.textContent = meridian;
      const hi =
        minute < 720
          ? en
            ? "Good morning"
            : "صباح الخير"
          : en
            ? minute < 1020
              ? "Good afternoon"
              : "Good evening"
            : "مساء الخير";
      if (greeting.textContent !== hi) greeting.textContent = hi;
      view.dataset.sky = state;
      view.classList.toggle("night", night);
      view.style.setProperty("--angle", deg + "deg");
      view.style.setProperty("--twilight", String(clamp((p - 0.675) * 6.25)));
      view.dataset.degrees = deg.toFixed(4);
      thumb.setAttribute("aria-valuenow", String(minute));
      thumb.setAttribute("aria-valuetext", text + " " + meridian);
      paint();
    }
    function go(v: number) {
      update(v);
      if (!light)
        window.scrollTo({ top: Math.round(dist * p), behavior: "instant" });
    }
    function measure() {
      let old = dist;
      light = lite.matches || view.dataset.light === "yes";
      root.classList.toggle("light", light);
      let a = view.getBoundingClientRect(),
        b = dial.getBoundingClientRect();
      w = a.width;
      h = a.height;
      cx = b.left - a.left + b.width / 2;
      cy = b.top - a.top + b.height / 2;
      d = b.width;
      dist = light ? 0 : Math.max(900, Math.round((h * 1.85) / 30) * 30);
      root.style.setProperty("--distance", dist + "px");
      if (old && scrollY <= old + 1 && dist !== old) go(p);
      else if (!light) moved(scrollY);
      update(p, true);
    }
    function angleOf(e: PointerEvent) {
      let b = dial.getBoundingClientRect();
      return (
        (Math.atan2(
          e.clientX - b.x - b.width / 2,
          b.y + b.height / 2 - e.clientY,
        ) *
          180) /
        Math.PI
      );
    }
    function down(e: PointerEvent) {
      if (drag !== -1 || e.button !== 0) return;
      thumb.setPointerCapture(e.pointerId);
      drag = e.pointerId;
      angle = angleOf(e);
      dragP = p;
      view.classList.add("holding");
    }
    function move(e: PointerEvent) {
      if (drag !== e.pointerId) return;
      const a = angleOf(e);
      dragP = clamp(dragP + (((a - angle + 540) % 360) - 180) / 450);
      angle = a;
      go(dragP);
    }
    function up(e: PointerEvent) {
      if (e.pointerId === drag) {
        drag = -1;
        view.classList.remove("holding");
        if (!light) moved(scrollY);
      }
    }
    function key(e: KeyboardEvent) {
      const focus = document.activeElement;
      if (
        !visible ||
        root.getBoundingClientRect().bottom < h * 0.9 ||
        document.querySelector("dialog[open]") ||
        focus?.matches("input,textarea,select") ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey
      )
        return;
      const k = e.key;
      let v = (
        { "1": 0, "2": 0.3, "3": 2 / 3, "4": 1 } as Record<string, number>
      )[k];
      if (focus === thumb) {
        if (["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].includes(k))
          v = p + (["ArrowUp", "ArrowRight"].includes(k) ? 1 : -1) / 60;
        if (k === "Home") v = 0;
        if (k === "End") v = 1;
      }
      if (v !== undefined) {
        e.preventDefault();
        go(v);
      }
    }
    function shortcut(e: MouseEvent) {
      let b = (e.target as HTMLElement).closest<HTMLElement>("[data-p]");
      if (b) go(+b.dataset.p!);
    }
    function native() {
      if (!st) moved(scrollY);
    }
    function lost(e: Event) {
      e.preventDefault();
      view.classList.remove("ready");
    }
    async function init() {
      try {
        const r = await (
          await import("./light")
        ).renderer(canvas, (s) => "/" + s);
        if (disposed) {
          r.destroy();
          return;
        }
        engine = r;
        draw();
      } catch {
        view.dataset.light = "yes";
        measure();
      }
    }
    const obs = new ResizeObserver(measure);
    obs.observe(view);
    const seen = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) paint();
    });
    seen.observe(view);
    measure();
    if (light) update(last.current, true);
    init();
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (disposed) return;
        gsap.registerPlugin(ScrollTrigger);
        st = ScrollTrigger.create({
          trigger: root,
          start: "top top",
          end: () => "+=" + Math.max(1, dist),
          invalidateOnRefresh: true,
          onUpdate: () => moved(scrollY),
          onRefresh: () => moved(scrollY),
        });
      },
    );
    function resize() {
      measure();
      st?.refresh();
    }
    thumb.addEventListener("pointerdown", down);
    thumb.addEventListener("pointermove", move);
    thumb.addEventListener("lostpointercapture", up);
    window.addEventListener("keydown", key);
    window.addEventListener("scroll", native, { passive: true });
    window.addEventListener("resize", resize);
    window.addEventListener("pageshow", resize);
    document.addEventListener("visibilitychange", paint);
    view.addEventListener("click", shortcut);
    lite.addEventListener("change", resize);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", init);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      engine?.destroy();
      st?.kill();
      seen.disconnect();
      obs.disconnect();
      thumb.removeEventListener("pointerdown", down);
      thumb.removeEventListener("pointermove", move);
      thumb.removeEventListener("lostpointercapture", up);
      window.removeEventListener("keydown", key);
      window.removeEventListener("scroll", native);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pageshow", resize);
      document.removeEventListener("visibilitychange", paint);
      view.removeEventListener("click", shortcut);
      lite.removeEventListener("change", resize);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", init);
    };
  }, [en]);
  return (
    <section ref={section} className="storyline">
      <div className="stage" data-sky="sun">
        <canvas aria-hidden="true" />
        <Header />
        <div className="dial">
          <div className="still" aria-hidden="true">
            {Array.from({ length: 72 }, (_, i) => (
              <i key={i} style={{ transform: "rotate(" + i * 5 + "deg)" }} />
            ))}
            <img className="plate" src="/saucer.webp" alt="" />
            <div className="needle">
              <img src="/spoon.webp" alt="" />
            </div>
            <img className="mug" src="/cup.webp" alt="" />
          </div>
          <div className="needle">
            <button
              role="slider"
              className="grab"
              aria-label={t(
                "اسحب الملعقة أو استخدم الأسهم لتغيير الوقت",
                "Drag the spoon or use arrow keys to set time",
              )}
              aria-valuemin={450}
              aria-valuemax={1350}
              aria-valuenow={450}
              aria-keyshortcuts="1 2 3 4"
            />
          </div>
        </div>
        <div className="message">
          <div className="hello">
            <Sun />
            <Sunset />
            <Moon />
            <span>{t("صباح الخير", "Good morning")}</span>
          </div>
          <h1>{t("لكل وقت قهوته", "Coffee for every hour")}</h1>
          <div className="readout" dir="ltr">
            <span className="time">
              {Array.from("07:30", (c, i) => (
                <span key={i}>{c}</span>
              ))}
            </span>
            <b className="period">{t("ص", "AM")}</b>
          </div>
          <div className="actions">
            <a href="/menu/63/" className="latte">
              <Coffee strokeWidth={1.25} />
              {t("لاتيه", "Latte")}
            </a>
            <a className="pill" href="/menu/">
              {t("تصفّح المنيو", "Explore menu")}
            </a>
          </div>
        </div>
        <button
          className="hint"
          onClick={() => {
            const el = section.current!;
            const end =
              el.offsetHeight - el.querySelector(".stage")!.clientHeight;
            window.scrollTo({
              top:
                scrollY >= end - 1
                  ? el.offsetHeight
                  : Math.min(end, scrollY + end * 0.18),
              behavior: "smooth",
            });
          }}
        >
          <ChevronDown strokeWidth={1.5} />
          {t("مرّر لتغيير الوقت", "Scroll to change the time")}
        </button>
        <div className="shortcuts">
          {[0, 0.3, 2 / 3, 1].map((v, i) => (
            <button key={i} data-p={v}>
              {t(
                ["الصباح", "الظهر", "الغروب", "الليل"][i],
                ["Morning", "Noon", "Sunset", "Night"][i],
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
