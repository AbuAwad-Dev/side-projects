import { Clock } from "./clock";
import { MenuPage } from "./menu";
export default function Home() {
  return (
    <main>
      <Clock />
      <MenuPage home />
    </main>
  );
}
