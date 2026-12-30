"use client";
import React, {
  createContext,
  useState,
  useEffect,
  useRef,
  useContext,
} from "react";
import {
  ShoppingBag,
  X,
  Menu,
  Trash2,
  Minus,
  Plus,
  ArrowUpRight,
  Check,
  Copy,
} from "lucide-react";
import { choice, Line, price, product } from "./catalog";
type ShopState = {
  en: boolean;
  lang: "en" | "ar";
  t: (ar: string, en: string) => string;
  swap: () => void;
  bag: Line[];
  cart: () => void;
  add: (line: Line) => void;
};
const State = createContext<ShopState>(null!);
export const useShop = () => useContext(State);
export function Price({ value }: { value: number }) {
  const { t } = useShop();
  return (
    <span className="price" dir="ltr">
      {value} <i aria-label={t("ريال", "SAR")}>#</i>
    </span>
  );
}
export function Qty({ n, on }: { n: number; on: (n: number) => void }) {
  const { t } = useShop();
  return (
    <div className="qty" dir="ltr">
      <button
        aria-label={t("نقص الكمية", "Decrease")}
        disabled={n <= 1}
        onClick={() => on(n - 1)}
      >
        <Minus />
      </button>
      <b>{n}</b>
      <button
        aria-label={t("زد الكمية", "Increase")}
        disabled={n >= 99}
        onClick={() => on(n + 1)}
      >
        <Plus />
      </button>
    </div>
  );
}
export function Modal({
  close,
  title,
  kind,
  children,
}: {
  close: () => void;
  title: string;
  kind: string;
  children: React.ReactNode;
}) {
  const d = useRef<HTMLDialogElement>(null);
  const { t } = useShop();
  useEffect(() => {
    const el = d.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={kind}
      aria-label={title}
      ref={d}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === d.current) close();
      }}
    >
      <div className="modalContent">
        <button
          aria-label={t("إغلاق", "Close")}
          className="close"
          onClick={close}
        >
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function Shop({ children }: { children: React.ReactNode }) {
  const [en, setEn] = useState(false),
    [bag, set] = useState<Line[]>([]),
    [show, open] = useState(false),
    [copied, mark] = useState("");
  const t = (a: string, b: string) => (en ? b : a);
  const lang = en ? "en" : "ar";
  const apply = (e: boolean) => {
    document.documentElement.lang = e ? "en" : "ar";
    document.documentElement.dir = e ? "ltr" : "rtl";
    setEn(e);
  };
  useEffect(() => {
    function restore() {
      try {
        apply(localStorage.barnsLang === "en");
        const raw = JSON.parse(localStorage.barnsBag || "[]");
        set(
          raw.filter(
            (l: Line) =>
              l &&
              product(l.id) &&
              Number.isInteger(l.count) &&
              l.count > 0 &&
              l.count <= 99 &&
              Number.isInteger(l.choice) &&
              l.choice >= 0 &&
              l.choice < Math.max(1, price(l.id).length),
          ),
        );
      } catch {}
    }
    restore();
    window.addEventListener("pageshow", restore);
    window.addEventListener("storage", restore);
    return () => {
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("storage", restore);
    };
  }, []);
  function save(items: Line[]) {
    const merged: Line[] = [];
    items.forEach((l) => {
      let prev = merged.find((a) => a.id === l.id && a.choice === l.choice);
      if (prev) prev.count = Math.min(99, prev.count + l.count);
      else merged.push({ ...l });
    });
    set(merged);
    mark("");
    try {
      localStorage.barnsBag = JSON.stringify(merged);
    } catch {}
  }
  const total = bag.reduce(
    (s, l) => s + (price(l.id)[l.choice] || 0) * l.count,
    0,
  );
  const incomplete = bag.some((l) => !price(l.id).length);
  const summary = bag
    .map(
      (l) =>
        l.count +
        " × " +
        product(l.id)[lang] +
        " " +
        choice(l.id, l.choice, en),
    )
    .join("\n");
  return (
    <State.Provider
      value={{
        en,
        t,
        lang,
        swap() {
          apply(!en);
          try {
            localStorage.barnsLang = en ? "ar" : "en";
          } catch {}
        },
        bag,
        cart: () => open(true),
        add: (l) => {
          save([...bag, l]);
          open(true);
        },
      }}
    >
      {children}
      {show && (
        <Modal
          kind="drawer"
          title={t("السلة", "Bag")}
          close={() => open(false)}
        >
          <h2>{t("سلّتك", "Your bag")}</h2>
          {!bag.length ? (
            <div className="empty">
              <ShoppingBag size={55} strokeWidth={1} />
              <h3>{t("سلّتك فارغة", "Your bag is empty")}</h3>
              <a className="pill" href="/menu/">
                {t("تصفّح المنيو", "Explore menu")}
              </a>
            </div>
          ) : (
            <>
              <div className="lines">
                {bag.map(({ id, count, choice: k }, i) => {
                  const edit = (patch: Partial<Line>) =>
                    save(bag.map((v, j) => (i === j ? { ...v, ...patch } : v)));
                  const prices = price(id);
                  return (
                    <article key={id + "-" + k}>
                      <img src={"/products/" + id + ".webp"} alt="" />
                      <div>
                        <b>{product(id)[lang]}</b>
                        {prices.length > 1 && (
                          <select
                            aria-label={t("تعديل الخيار", "Edit option")}
                            value={k}
                            onChange={(e) => edit({ choice: +e.target.value })}
                          >
                            {prices.map((_, j) => (
                              <option key={j} value={j}>
                                {choice(id, j, en)}
                              </option>
                            ))}
                          </select>
                        )}
                        <Qty n={count} on={(count) => edit({ count })} />
                      </div>
                      <div>
                        {prices.length ? (
                          <Price value={prices[k] * count} />
                        ) : (
                          t("عند الطلب", "In app")
                        )}
                        <button
                          aria-label={t("حذف", "Remove")}
                          onClick={() => save(bag.filter((_, j) => j !== i))}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
              <div className="checkout">
                <h3>
                  {incomplete
                    ? t("مجموع الأصناف المسعّرة", "Priced items only")
                    : t("الإجمالي التقديري", "Estimated total")}
                  {total > 0 && <Price value={total} />}
                </h3>
                <p>
                  {t(
                    "معاينة فقط. انسخ اختياراتك ثم أعد اختيارها في تطبيق بارنز للتأكد من الأسعار وإتمام الطلب. السلة لا تنتقل تلقائيًا.",
                    "Preview only. Copy your list and select the items again in the Barn’s app to confirm prices and order. Your bag is not transferred.",
                  )}
                </p>
                <button
                  className="pill"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(summary);
                      mark("yes");
                    } catch {
                      mark("manual");
                    }
                  }}
                >
                  {copied === "yes" ? <Check /> : <Copy />}
                  {copied === "yes"
                    ? t("تم النسخ", "Copied")
                    : t("انسخ اختياراتي", "Copy my list")}
                </button>
                {copied === "manual" && (
                  <textarea
                    readOnly
                    value={summary}
                    onFocus={(e) => e.currentTarget.select()}
                  />
                )}
                <nav>
                  <a
                    href="https://apps.apple.com/sa/app/barns/id6469034756"
                    target="_blank"
                    rel="noreferrer"
                  >
                    App Store <ArrowUpRight />
                  </a>
                  <a
                    href="https://play.google.com/store/apps/details?id=cloud.cofe.barns"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Google Play <ArrowUpRight />
                  </a>
                </nav>
                <button className="back" onClick={() => open(false)}>
                  {t("متابعة التسوّق", "Keep shopping")}
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </State.Provider>
  );
}
export function Header() {
  const { en, t, cart, swap, bag } = useShop(),
    [nav, setNav] = useState(false);
  const count = bag.reduce((s, l) => s + l.count, 0);
  const links = (
    <>
      <a href="/menu/">{t("المنيو", "Menu")}</a>
      <a href="/branches/">{t("الفروع", "Locations")}</a>
      <a href="/story/">{t("قصتنا", "Our story")}</a>
    </>
  );
  return (
    <header>
      <a
        className="brand"
        href="/"
        aria-label={t("بارنز الرئيسية", "Barn’s home")}
      >
        <img alt="Barn’s" src="/logo.png" />
      </a>
      <nav>{links}</nav>
      <div className="tools">
        <button onClick={cart} aria-label={t("السلة", "Bag")}>
          <ShoppingBag strokeWidth={1.45} />
          {count > 0 && <sup>{count}</sup>}
        </button>
        <button onClick={swap}>{en ? "عربي" : "EN"}</button>
        <button
          className="hamb"
          aria-label={t("التنقل", "Navigation")}
          onClick={() => setNav(true)}
        >
          <Menu />
        </button>
      </div>
      {nav && (
        <Modal
          kind="drawer"
          title={t("التنقل", "Navigation")}
          close={() => setNav(false)}
        >
          <nav className="mobileNav">{links}</nav>
        </Modal>
      )}
    </header>
  );
}
