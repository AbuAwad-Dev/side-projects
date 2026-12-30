"use client";
import { useEffect, useRef, useState } from "react";
import {
  ShoppingBag,
  Plus,
  Play,
  Pause,
  RotateCcw,
  Search,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import {
  categories,
  choice,
  price,
  product,
  products,
  searchKey,
  source,
} from "./catalog";
import { Header, Price, Qty, useShop } from "./store";
function Pour() {
  const video = useRef<HTMLVideoElement>(null),
    slider = useRef<HTMLInputElement>(null);
  const [paused, set] = useState(true),
    [ended, end] = useState(false),
    [error, fail] = useState(false);
  const { t } = useShop();
  useEffect(() => {
    const v = video.current!,
      mq = matchMedia("(prefers-reduced-motion: reduce)");
    if (!mq.matches) v.play().catch(() => {});
    const hide = () => {
      if (document.hidden || mq.matches) v.pause();
    };
    document.addEventListener("visibilitychange", hide);
    mq.addEventListener("change", hide);
    let id = 0;
    function sync() {
      cancelAnimationFrame(id);
      if (v.duration && slider.current)
        slider.current.value = String((v.currentTime / v.duration) * 1000);
      if (!v.paused) id = requestAnimationFrame(sync);
    }
    v.addEventListener("play", sync);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      mq.removeEventListener("change", hide);
      v.removeEventListener("play", sync);
      cancelAnimationFrame(id);
    };
  }, []);
  return (
    <>
      <div className="macro">
        {error ? (
          <img src="/media/latte.webp" alt="" />
        ) : (
          <video
            aria-label={t("صبّة آيس لاتيه", "Iced latte pour")}
            ref={video}
            muted
            playsInline
            preload="auto"
            poster="/media/pour.webp"
            onError={(e) => {
              if (e.target === e.currentTarget && e.currentTarget.error)
                fail(true);
            }}
            onPause={() => set(true)}
            onPlay={() => {
              set(false);
              end(false);
            }}
            onEnded={() => {
              end(true);
              set(true);
            }}
          >
            <source
              media="(max-width: 760px)"
              src="/media/mobile.mp4"
              type="video/mp4"
            />
            <source
              media="(max-width: 760px)"
              src="/media/mobile.webm"
              type="video/webm"
            />
            <source src="/media/pour.mp4" type="video/mp4" />
            <source src="/media/pour.webm" type="video/webm" />
          </video>
        )}
      </div>
      {!error && (
        <div className="preview">
          <label htmlFor="progress">
            {t("معاينة التحضير", "Preparation preview")}
          </label>
          <div dir="ltr">
            <button
              aria-label={
                paused
                  ? t("تشغيل الصبّة", "Play pour")
                  : t("إيقاف الصبّة", "Pause pour")
              }
              onClick={() => {
                const v = video.current!;
                if (v.paused) v.play().catch(() => {});
                else v.pause();
              }}
            >
              {ended ? <RotateCcw /> : paused ? <Play /> : <Pause />}
            </button>
            <input
              id="progress"
              ref={slider}
              type="range"
              min="0"
              max="1000"
              defaultValue="0"
              onInput={(e) => {
                const v = video.current!;
                v.pause();
                if (v.duration)
                  v.currentTime = v.duration * (+e.currentTarget.value / 1000);
                end(false);
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
export function Details({ id }: { id: string }) {
  const { en, lang, t, add } = useShop(),
    p = product(id);
  const [q, setQ] = useState(1),
    [k, setK] = useState(0);
  const sizes = price(id),
    iced = id === "398";
  const coffee =
    p.cat < 2 &&
    ![255, 372, 374, 400, 377, 122, 115, 126, 366, 368, 399, 402].includes(+id);
  function back() {
    if (
      document.referrer.startsWith(location.origin + "/") &&
      history.length > 1
    )
      history.back();
    else location.href = "/menu/";
  }
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        !document.querySelector("dialog[open]") &&
        !e.defaultPrevented
      )
        back();
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, []);
  return (
    <main className={"details " + (iced ? "iced" : "regular")}>
      <Header />
      <div className="detailBody">
        <div className="description">
          <button className="crumb" onClick={back}>
            {en ? <ArrowLeft /> : <ArrowRight />}
            {categories[p.cat][+en]}
          </button>
          <h1 className={p[lang].length > 17 ? "long" : ""}>{p[lang]}</h1>
          {!iced && <p className="desc">{en ? p.english : p.desc}</p>}
          {sizes.length > 1 && (
            <h2>
              {coffee
                ? t("كيف تحب قهوتك؟", "How do you like your coffee?")
                : t("اختر الحجم", "Select a size")}
            </h2>
          )}
          {sizes.length > 1 && (
            <div className="sizes">
              {sizes.map((s, i) => (
                <button key={i} aria-pressed={k === i} onClick={() => setK(i)}>
                  {choice(id, i, en)}
                </button>
              ))}
            </div>
          )}
          {iced ? (
            <Pour />
          ) : (
            <div className="regularImage">
              <img src={"/products/" + id + ".webp"} alt={p[lang]} />
            </div>
          )}
          <div className="cost">
            {sizes.length ? (
              <>
                <Price value={sizes[k] * q} />
                <a target="_blank" rel="noreferrer" href={source(id)}>
                  {t("سعر تقديري", "Price guide")} ↗
                </a>
              </>
            ) : (
              t("تأكّد من السعر في التطبيق", "Check price in the app")
            )}
          </div>
          <div className="buy">
            <button
              className="pill"
              onClick={() => add({ id, count: q, choice: k })}
            >
              <ShoppingBag />
              {t("أضف للسلة", "Add to bag")}
            </button>
            <Qty n={q} on={setQ} />
          </div>
        </div>
      </div>
    </main>
  );
}
function First() {
  const box = useRef<HTMLDivElement>(null);
  const { t } = useShop();
  useEffect(() => {
    const el = box.current!;
    let stop = () => {},
      disposed = false;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
        ([{ gsap }, { ScrollTrigger }]) => {
          if (disposed) return;
          gsap.registerPlugin(ScrollTrigger);
          const image = el.querySelector("img")!,
            dial = document.querySelector<HTMLElement>(".dial")!,
            stage = document.querySelector<HTMLElement>(".stage")!;
          // The round crop follows the saucer as the sticky hero releases.
          const ani = gsap.fromTo(
            image,
            {
              x: () =>
                dial.getBoundingClientRect().left +
                dial.offsetWidth / 2 -
                image.offsetLeft -
                image.offsetWidth / 2,
              y: () =>
                dial.offsetTop +
                (getComputedStyle(dial).transform === "none"
                  ? dial.offsetHeight / 2
                  : 0) -
                stage.offsetHeight -
                el.offsetHeight / 2,
              scale: () => (dial.offsetWidth * 0.55) / image.offsetWidth,
              opacity: 0,
            },
            {
              x: 0,
              y: 0,
              scale: 1,
              opacity: 1,
              ease: "power2.out",
              scrollTrigger: {
                trigger: el,
                start: "top bottom",
                end: "center 65%",
                scrub: true,
                invalidateOnRefresh: true,
              },
            },
          );
          stop = () => {
            ani.scrollTrigger?.kill();
            ani.kill();
          };
        },
      );
    return () => {
      disposed = true;
      stop();
    };
  }, []);
  return (
    <div className="first" ref={box}>
      <a href="/menu/398/">
        <img
          src="/media/latte.webp"
          loading="lazy"
          width="640"
          height="640"
          style={{ height: "auto" }}
          alt=""
        />
        <span>
          {t("القهوة الباردة", "Cold coffee")}
          <strong>{t("آيس لاتيه", "Iced Latte")}</strong>
          <small>{t("شاهد التحضير", "Watch the pour")} ←</small>
        </span>
      </a>
    </div>
  );
}
export function MenuPage({ home = false }: { home?: boolean }) {
  const { t, lang, en, cart, bag } = useShop();
  const [query, search] = useState(""),
    [cat, filter] = useState(-1),
    [id, select] = useState(""),
    [ready, setReady] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const restore = useRef<{ top: number; offset?: number } | null>(null);
  const key = "barns-list-" + (home ? "home" : "menu");
  useEffect(() => {
    const item = new URLSearchParams(location.search).get("item") || "";
    if (!home && product(item)) select(item);
    else if (
      (
        performance.getEntriesByType(
          "navigation",
        )[0] as PerformanceNavigationTiming
      )?.type === "back_forward"
    ) {
      try {
        const state = JSON.parse(sessionStorage.getItem(key) || "null");
        if (state) {
          search(state.query);
          filter(state.cat);
          restore.current = state;
        }
      } catch {}
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready || !restore.current) return;
    let disposed = false;
    const position = restore.current;
    const place = () => {
      if (disposed) return;
      window.scrollTo({ top: position.top, behavior: "instant" });
      const nav = list.current?.querySelector(".filters nav");
      if (nav) nav.scrollLeft = position.offset || 0;
    };
    place();
    document.fonts.ready.then(() => requestAnimationFrame(place));
    return () => {
      disposed = true;
    };
  }, [ready]);
  useEffect(() => {
    const save = () => {
      if (!id)
        try {
          sessionStorage.setItem(
            key,
            JSON.stringify({
              query,
              cat,
              top: scrollY,
              offset: list.current?.querySelector(".filters nav")?.scrollLeft,
            }),
          );
        } catch {}
    };
    addEventListener("pagehide", save);
    return () => removeEventListener("pagehide", save);
  }, [id, cat, query]);
  useEffect(() => {
    if (
      !ready ||
      !list.current ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (
        performance.getEntriesByType(
          "navigation",
        )[0] as PerformanceNavigationTiming
      )?.type === "back_forward"
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const el = e.target as HTMLElement;
            if (!el.dataset.seen)
              el.animate(
                [
                  {
                    transform:
                      "translate3d(" +
                      (en ? "-" : "") +
                      "10px,18px,0) scale(.975)",
                  },
                  { transform: "translate3d(0,0,0) scale(1)" },
                ],
                {
                  duration: 420,
                  delay: (Number(el.dataset.index) % 4) * 38,
                  easing: "cubic-bezier(.16,.8,.24,1)",
                  fill: "backwards",
                },
              );
            el.dataset.seen = "1";
            observer.unobserve(el);
          }
        });
      },
      { rootMargin: "0px 0px 20px 0px" },
    );
    list.current
      .querySelectorAll("article img")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [cat, query, ready, en]);
  function top() {
    if (list.current)
      scrollTo({
        top: scrollY + list.current.getBoundingClientRect().top,
        behavior: "instant",
      });
  }
  if (id) return <Details id={id} />;
  const matches = products.filter(
    (i) =>
      (cat === -1 || i.cat === cat) &&
      searchKey(i.ar + i.en).includes(searchKey(query)),
  );
  return (
    <>
      {!home && <Header />}
      {home && <First />}
      <section className="catalog" ref={list}>
        <div className="menuTitle">
          <h1>{t("المنيو", "Menu")}</h1>
          <label>
            <Search />
            <input
              type="search"
              value={query}
              placeholder={t(
                "ابحث عن مشروبك أو وجبتك",
                "Search drinks and bites",
              )}
              aria-label={t("بحث", "Search")}
              onChange={(e) => {
                search(e.target.value);
                filter(-1);
              }}
            />
          </label>
        </div>
        <div className="filters">
          <nav>
            {[["الكل", "All"], ...categories].map((x, i) => (
              <button
                key={i}
                aria-pressed={cat === i - 1}
                onClick={(e) => {
                  filter(i - 1);
                  top();
                  e.currentTarget.scrollIntoView({
                    block: "nearest",
                    inline: "nearest",
                  });
                }}
              >
                {x[+en]}
              </button>
            ))}
          </nav>
          <button
            className="mini"
            aria-label={t("عرض السلة", "View bag")}
            onClick={cart}
          >
            <ShoppingBag />
            {bag.reduce((n, x) => n + x.count, 0) || ""}
          </button>
        </div>
        <p className="note">
          {t(
            "الأسعار تقديرية وقد تختلف حسب الفرع. تأكّد منها في تطبيق بارنز.",
            "Guide prices vary by location. Confirm in the Barn’s app.",
          )}
        </p>
        {categories.map((c, j) => {
          const part = matches.filter((i) => i.cat === j);
          return part.length ? (
            <section key={j}>
              <h2>{c[+en]}</h2>
              <div className="grid">
                {part.map((i, k) => (
                  <article key={i.id}>
                    <a href={"/menu/" + i.id + "/"}>
                      <div>
                        <img
                          loading={k < 4 && j === 0 && !home ? "eager" : "lazy"}
                          decoding="async"
                          src={"/products/" + i.id + ".webp"}
                          alt=""
                          data-index={k}
                        />
                      </div>
                      <h3>{i[lang]}</h3>
                      <span>
                        {price(i.id).length ? (
                          <>
                            {price(i.id).length > 1 && t("من ", "From ")}
                            <Price value={price(i.id)[0]} />
                          </>
                        ) : (
                          t("السعر في التطبيق", "Price in app")
                        )}
                      </span>
                      <b>
                        <Plus size={21} />
                      </b>
                    </a>
                  </article>
                ))}
              </div>
            </section>
          ) : null;
        })}
        {!matches.length && (
          <div className="empty">
            {t("ما لقينا نتائج", "No results")}
            <button
              className="pill"
              onClick={() => {
                search("");
                filter(-1);
              }}
            >
              {t("عرض الكل", "Show all")}
            </button>
          </div>
        )}
      </section>
      <Footer />
    </>
  );
}
export function Footer() {
  const { t } = useShop();
  return (
    <footer>
      <a href="/">
        <img alt="Barn’s" src="/logo.png" />
      </a>
      <a href="/menu/">{t("المنيو", "Menu")}</a>
      <a href="/branches/">{t("الفروع", "Locations")}</a>
      <a href="/story/">{t("قصتنا", "Our story")}</a>
    </footer>
  );
}
