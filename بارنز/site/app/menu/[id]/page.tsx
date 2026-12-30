import { products, product } from "../../catalog";
import { Details } from "../../menu";
export function generateStaticParams() {
  return products.map(({ id }) => ({ id }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const p = product((await params).id);
  return { title: p.ar + " | " + p.en + " · بارنز" };
}
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Details id={(await params).id} />;
}
