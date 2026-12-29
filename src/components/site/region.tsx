import { altFor, getJourneys, getPlaces } from "@/lib/cards";
import { getT } from "@/lib/i18n";
import { pick, type Locale } from "@/lib/locales";
import { REGIONS } from "@/lib/regions";
import { Journey, Place } from "./cards";
import { ClosingBand, Crumbs, PhotoHead } from "./page-parts";
/** Landing page for Egypt or abroad: places in unequal columns, then the journeys that use them. */
export async function Region({ l, region }: { l: Locale; region: "egypt" | "world" }) {
  const [t, all, journeys] = await Promise.all([getT(l), getPlaces(l), getJourneys(l)]);
  const places = all.filter((p) => p.region === region);
  const js = journeys.filter((j) => j.dest.some((d) => places.some((p) => p.slug === d))).slice(0, 6);
  const image = region === "egypt" ? "/media/aswan.jpg" : "/media/santorini.jpg";
  const groups = region === "world" ? [...REGIONS.map((r) => ({ name: pick(r.name, l), list: places.filter((p) => r.slugs.includes(p.slug)) })), { name: t("menu.more"), list: places.filter((p) => !REGIONS.some((r) => r.slugs.includes(p.slug))) }].filter((g) => g.list.length) : [{ name: "", list: places }];
  return (
    <>
      <PhotoHead image={image} alt={await altFor(image, l)} title={t(`${region}.title`)} text={t(`${region}.text`)} crumbs={<Crumbs l={l} light items={[{ label: t(`nav.${region}`) }]} />} />
      <div className="wrap band">{groups.map((g, k) => <section key={k} className={k ? "mt-20" : ""}>{g.name ? <h2 className="d2 mb-8">{g.name}</h2> : <h2 className="sr-only">{t("dest.title")}</h2>}<div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{g.list.map((p, i) => <div key={p.slug} className={region === "egypt" && i % 3 === 1 ? "lg:mt-16" : ""}><Place p={p} tall={region === "egypt"} /></div>)}</div></section>)}</div>
      <section className="band bg-mist"><div className="wrap"><h2 className="d2">{t("nav.journeys")}</h2><div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{js.map((j) => <Journey key={j.slug} j={j} level={3} />)}</div></div></section>
      <ClosingBand l={l} title={t("dest.closing")} text={t("dest.closingText")} />
    </>
  );
}
