"use client";
import { Header, useShop } from "../store";
import { Footer } from "../menu";
export default function Story() {
  const { lang, t } = useShop();
  return (
    <>
      <Header />
      <main className="about">
        <article>
          <b>1992</b>
          <h1>{t("قصّتنا", "Our story")}</h1>
          <p>
            {t(
              "بدأت حكاية بارنز في السعودية عام 1992. كنّا من أوائل العلامات المحلية للقهوة، وأول مقهى يقدّم خدمة الطلب من السيارة في المملكة.",
              "Our story began in Saudi Arabia in 1992. One of the first homegrown coffee brands, Barn’s pioneered drive-through coffee in the Kingdom.",
            )}
          </p>
          <a
            href={"https://barns.com.sa/" + lang + "/about-us"}
            target="_blank"
            rel="noreferrer"
          >
            {t("اقرأ القصة كاملة", "Read the full story")} ↗
          </a>
        </article>
        <img alt="" src="/products/116.webp" />
      </main>
      <Footer />
    </>
  );
}
