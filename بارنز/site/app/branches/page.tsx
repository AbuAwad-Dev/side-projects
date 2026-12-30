"use client";
import { useState } from "react";
import { useShop, Header } from "../store";
import { Footer } from "../menu";
import { MapPin, Search, ArrowUpRight } from "lucide-react";
import branches from "../locations.json";
import { searchKey } from "../catalog";
export default function Page() {
  const { lang, t } = useShop(),
    [q, search] = useState(""),
    [limit, show] = useState(24);
  const list = branches.filter((x) =>
    searchKey([...x.ar, ...x.en].join(" ")).includes(searchKey(q)),
  );
  return (
    <>
      <Header />
      <main className="catalog branches">
        <div className="menuTitle">
          <h1>{t("فروعنا", "Locations")}</h1>
          <label>
            <Search />
            <input
              type="search"
              placeholder={t("اسم الفرع أو الشارع", "Branch name or street")}
              value={q}
              onChange={(e) => {
                search(e.target.value);
                show(24);
              }}
            />
          </label>
        </div>
        <p>
          {t("دليل الفروع", "Branch directory")} · {list.length}
        </p>
        <section>
          {list.slice(0, limit).map((b, j) => (
            <a key={b.url + j} href={b.url} target="_blank" rel="noreferrer">
              <MapPin />
              <div>
                <h3>{b[lang][0]}</h3>
                {b[lang][1]}
              </div>
              <ArrowUpRight />
            </a>
          ))}
        </section>
        {limit < list.length && (
          <button className="pill" onClick={() => show(limit + 24)}>
            {t("عرض المزيد", "Show more")}
          </button>
        )}
        <a
          className="locator"
          target="_blank"
          rel="noreferrer"
          href={"https://barns.com.sa/" + lang + "/store-locator"}
        >
          {t("دليل بارنز الرسمي", "Official locator")} ↗
        </a>
      </main>
      <Footer />
    </>
  );
}
