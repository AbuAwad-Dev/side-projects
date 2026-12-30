import "./styles.css";
import { Shop } from "./store";
export const metadata = {
  title: "بارنز | لكل وقت قهوته · Barn’s",
  description: "اكتشف قهوة بارنز وتصفّح المنيو والفروع.",
  icons: { icon: "/logo.png" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          href="/arabic.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <Shop>{children}</Shop>
      </body>
    </html>
  );
}
