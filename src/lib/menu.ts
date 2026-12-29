import "server-only";
import { cache } from "react";
import type { MenuItem } from "@/components/site/header";
import { getPlaces } from "./cards";
import { getT } from "./i18n";
import { pick, type Locale } from "./locales";
import { REGIONS } from "./regions";
import { getSettings, listContent } from "./site";

/** The mega menu is assembled from what is published. Switching a service off removes it everywhere. */
export const buildMenu = cache(async (l: Locale): Promise<MenuItem[]> => {
  const [t, places, exps, services, offers, { navigation: n }] = await Promise.all([getT(l), getPlaces(l), listContent("experience"), listContent("service"), listContent("offer"), getSettings()]);
  const h = (p: string) => `/${l}${p}`;
  const link = (slugs: string[] | null, region: "egypt" | "world") => places.filter((p) => p.region === region && (!slugs || slugs.includes(p.slug))).map((p) => ({ href: h(`/destinations/${p.slug}`), label: p.name }));
  const known = REGIONS.flatMap((r) => r.slugs);
  const rest = places.filter((p) => p.region === "world" && !known.includes(p.slug)).map((p) => p.slug);
  const svc = (g: string[]) => services.filter((s) => g.includes(s.group)).map((s) => ({ href: h(`/services/${s.slug}`), label: pick(s.name, l), note: pick(s.summary, l) }));
  const group = (title: string, slugs: string[]) => ({ title, links: link(slugs, "egypt") });
  const egypt = [group(t("menu.cities"), ["cairo", "giza", "alexandria", "luxor", "aswan"]), group(t("menu.sea"), ["hurghada", "sharm-el-sheikh", "el-gouna", "marsa-alam", "dahab", "north-coast"]), group(t("menu.desert"), ["siwa", "white-desert"])];
  const listed = egypt.flatMap((g) => g.links.map((x) => x.href));
  egypt[2].links.push(...link(null, "egypt").filter((x) => !listed.includes(x.href)));
  const photo = (slug: string) => { const p = places.find((x) => x.slug === slug) ?? places[0]; return p && { src: p.image, alt: p.alt, caption: `${p.name}: ${p.tagline}`, href: h(`/destinations/${p.slug}`) }; };
  const items: (MenuItem | false)[] = [
    n.showEgypt && { key: "egypt", label: t("nav.egypt"), href: h("/egypt"), groups: egypt.filter((g) => g.links.length), photo: photo("aswan") },
    n.showWorld && { key: "world", label: t("nav.world"), href: h("/world"), groups: [...REGIONS.map((r) => ({ title: pick(r.name, l), links: link(r.slugs, "world") })), { title: t("menu.more"), links: link(rest, "world") }].filter((g) => g.links.length), photo: photo("santorini") },
    n.showJourneys && { key: "journeys", label: t("nav.journeys"), href: h("/journeys"), groups: [
      { title: t("menu.styles"), links: exps.map((e) => ({ href: h(`/experiences/${e.slug}`), label: pick(e.name, l) })) },
      { title: t("menu.tools"), links: [{ href: h("/plan"), label: t("cta.plan"), note: t("menu.planNote") }, { href: h("/mood"), label: t("mood.start"), note: t("menu.moodNote") }, { href: h("/compare"), label: t("compare.title"), note: t("menu.compareNote") }, { href: h("/destinations"), label: t("menu.map"), note: t("menu.mapNote") }, ...(offers.length ? [{ href: h("/offers"), label: t("nav.offers") }] : [])] },
    ], photo: photo("siwa") },
    n.showServices && { key: "services", label: t("nav.services"), href: h("/services"), groups: [{ links: svc(["travel", "faith"]) }] },
    n.showBusiness && { key: "business", label: t("nav.business"), href: h("/business"), groups: [{ links: [...svc(["business"]), { href: h("/business/request"), label: t("co.title"), note: t("menu.coNote") }] }] },
    n.showStories && { key: "stories", label: t("nav.stories"), href: h("/stories") },
    n.showAbout && { key: "about", label: t("nav.about"), href: h("/about") },
  ];
  return items.filter((i) => !!i);
});
