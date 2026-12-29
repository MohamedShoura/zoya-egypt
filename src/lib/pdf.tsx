import "server-only";
import path from "node:path";
import { Document, Font, Image, Page, Path, StyleSheet, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import sharp from "sharp";
import { LOGO_PATH, LOGO_VIEWBOX } from "@/generated/logo";
import type { Item } from "./content-types";
import { getT, type T } from "./i18n";
import { fmtDate, fmtMoney, fmtNumber, pick, type Locale } from "./locales";
import type { PublicQuote } from "./quotes";
import { getSettings, publicPrice } from "./site";
import type { Summary } from "./summary";
import { mediaFile } from "./uploads";

// TrueType copies of the site fonts (SIL Open Font License). The PDF engine cannot subset the woff2 files.
const f = (name: string) => path.join(process.cwd(), "src/assets/fonts", `${name}.ttf`);
Font.register({ family: "Figtree", fonts: [{ src: f("Figtree-Regular") }, { src: f("Figtree-SemiBold"), fontWeight: 600 }] });
Font.register({ family: "Plex", fonts: [{ src: f("PlexArabic-Regular") }, { src: f("PlexArabic-SemiBold"), fontWeight: 600 }] });
Font.register({ family: "Italiana", src: f("Italiana-Regular") });
Font.registerHyphenationCallback((w) => [w]);

const C = { green: "#167052", ink: "#10231D", soft: "#4A5F58", line: "#CFDDD7", mint: "#E3F1EB" };
function sheet(l: Locale) {
  const ar = l === "ar";
  const align = ar ? ("right" as const) : ("left" as const), row = ar ? ("row-reverse" as const) : ("row" as const);
  const direction = ar ? ("rtl" as const) : ("ltr" as const);
  return StyleSheet.create({
    page: { fontFamily: ar ? ["Plex", "Figtree"] : ["Figtree", "Plex"], fontSize: 10.5, lineHeight: 1.55, color: C.ink, paddingTop: 42, paddingBottom: 66, paddingHorizontal: 46, textAlign: align, direction },
    head: { flexDirection: row, justifyContent: "space-between", alignItems: "center", marginBottom: 22 },
    h1: { fontFamily: ar ? ["Plex", "Figtree"] : ["Italiana", "Plex"], fontSize: 27, lineHeight: 1.25, marginBottom: 5, textAlign: align, direction },
    h2: { fontWeight: 600, fontSize: 13, color: C.green, marginTop: 18, marginBottom: 6, textAlign: align, direction },
    b: { fontWeight: 600, textAlign: align, direction }, p: { textAlign: align, direction }, soft: { color: C.soft, textAlign: align, direction },
    photo: { height: 178, marginBottom: 20, objectFit: "cover" },
    fact: { flexDirection: row, borderTopWidth: 0.7, borderColor: C.line, paddingVertical: 5 }, k: { width: 130, color: C.soft, textAlign: align, direction }, v: { flex: 1, textAlign: align, direction },
    cols: { flexDirection: row, gap: 24 }, col: { flex: 1 },
    foot: { position: "absolute", bottom: 26, left: 46, right: 46, borderTopWidth: 0.7, borderColor: C.line, paddingTop: 8, flexDirection: row, justifyContent: "space-between", fontSize: 8.5, color: C.soft },
    num: { width: 86, textAlign: ar ? "left" : "right" }, qty: { width: 54, textAlign: "center" },
  });
}
type S = ReturnType<typeof sheet>;
const photo = async (src: string) => { const file = mediaFile(src); try { return file && (await sharp(file).resize(1000, 356, { fit: "cover" }).jpeg({ quality: 74 }).toBuffer()); } catch { return null; } };
type Contact = Awaited<ReturnType<typeof getSettings>>["contact"];
function Frame({ s, title, l, c, children }: { s: S; title: string; l: Locale; c: Contact; children: React.ReactNode }) {
  const [, , w, h] = LOGO_VIEWBOX.split(" ").map(Number);
  return <Document title={title} author="ZOYA Egypt" language={l}><Page size="A4" style={s.page}><View style={s.head} fixed><Svg viewBox={LOGO_VIEWBOX} style={{ width: 120, height: (120 * h) / w }}><Path d={LOGO_PATH} fill={C.green} fillRule="evenodd" /></Svg><Text style={{ color: C.soft, fontSize: 9 }}>zoyaeg.com</Text></View>{children}<View style={s.foot} fixed><Text>{c.phone1}</Text><Text>{c.email}</Text><Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} /></View></Page></Document>;
}
const Facts = ({ s, rows }: { s: S; rows: [string, string][] }) => <View>{rows.filter((r) => r[1]).map(([k, v]) => <View key={k} style={s.fact} wrap={false}><Text style={s.k}>{k}</Text><Text style={s.v}>{v}</Text></View>)}</View>;
const List = ({ s, h, items }: { s: S; h: string; items: string[] }) => (items.length ? <View style={s.col}><Text style={s.h2}>{h}</Text>{items.map((x) => <Text key={x} style={[s.p, { marginBottom: 3 }]}>{x}</Text>)}</View> : null);
const length = (t: T, d: number, n: number) => (n === 1 ? t("duration.one", { d }) : t("duration", { d, n }));

export async function journeyPdf(j: Item<"journey">, places: string[], l: Locale) {
  const [t, { contact }, img] = await Promise.all([getT(l), getSettings(), photo(j.image)]);
  const s = sheet(l), title = pick(j.title, l), daily = j.itinerary.length === j.days;
  return renderToBuffer(<Frame s={s} title={title} l={l} c={contact}>
    {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF image, no alt attribute in this renderer */}
    {img && <Image src={img} style={s.photo} />}
    <Text style={s.h1}>{title}</Text><Text style={s.soft}>{length(t, j.days, j.nights)}</Text><Text style={[s.p, { marginTop: 8 }]}>{pick(j.summary, l)}</Text>
    <Text style={s.h2}>{t(daily ? "p.days" : "p.stages")}</Text>{j.itinerary.map((d, i) => <View key={i} wrap={false} style={{ marginBottom: 8 }}><Text style={s.b}>{daily ? `${t("p.day", { n: i + 1 })}: ` : ""}{pick(d.title, l)}</Text><Text style={s.soft}>{pick(d.text, l)}</Text></View>)}<Text style={s.soft}>{t("p.suggested")}</Text>
    <Text style={s.h2}>{t("p.facts")}</Text><Facts s={s} rows={[[t("compare.places"), places.join(l === "ar" ? "، " : ", ")], ...(["hotels", "rooms", "meals", "flights", "transfers", "tours", "cancellation"] as const).map((k): [string, string] => [t(`p.${k}`), pick(j[k], l)]), [t("p.priceTitle"), publicPrice(j) ? t("price.from", { x: fmtMoney(j.priceFrom!, j.currency, l) }) : t("price.request")]]} />
    <View style={s.cols}><List s={s} h={t("p.included")} items={j.included.map((x) => pick(x, l))} /><List s={s} h={t("p.excluded")} items={j.excluded.map((x) => pick(x, l))} /></View>
  </Frame>);
}
export async function planPdf(p: Summary, l: Locale) {
  const [t, { contact }, img] = await Promise.all([getT(l), getSettings(), photo(p.image)]);
  const s = sheet(l);
  return renderToBuffer(<Frame s={s} title={p.title} l={l} c={contact}>
    {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF image, no alt attribute in this renderer */}
    {img && <Image src={img} style={s.photo} />}
    <Text style={s.h1}>{p.title}</Text><Text style={s.soft}>{t("q.for", { x: p.name })}</Text><Text style={s.soft}>{t("thanks.ref")}: {p.ref}</Text>
    {p.plan.length > 0 && <><Text style={s.h2}>{t("plan.outline")}</Text>{p.plan.map((x) => <View key={x.slug} wrap={false} style={{ marginBottom: 8 }}><Text style={s.b}>{x.name}</Text><Text style={s.p}>{t(x.nights === 1 ? "b.night" : "b.nightsN", { n: x.nights })} {t("b.fromDay", { n: x.from })}</Text><Text style={s.soft}>{x.ideas.join(l === "ar" ? "، " : ", ")}</Text></View>)}</>}
    <Text style={s.h2}>{t("plan.details")}</Text><Facts s={s} rows={p.rows} /><Text style={[s.soft, { marginTop: 12 }]}>{t("b.reviewNote")}</Text>
  </Frame>);
}
export async function quotePdf(q: PublicQuote, l: Locale) {
  const [t, { contact }] = await Promise.all([getT(l), getSettings()]);
  const s = sheet(l), m = (n: number) => fmtMoney(n, q.currency, l), row = { ...s.fact, paddingVertical: 7 };
  return renderToBuffer(<Frame s={s} title={`${t("q.title")} ${q.number}`} l={l} c={contact}>
    <Text style={s.h1}>{q.title}</Text><Facts s={s} rows={[[t("q.title"), q.number], [t("form.name"), q.customer], [t("thanks.ref"), q.ref], [t("p.dates"), t("q.valid", { x: fmtDate(q.validUntil, l) })]]} />
    <View style={{ marginTop: 20 }}><View style={{ ...row, backgroundColor: C.mint, borderTopWidth: 0, paddingHorizontal: 8 }}><Text style={[s.v, s.b]}>{t("q.item")}</Text><Text style={[s.qty, { fontWeight: 600 }]}>{t("q.qty")}</Text><Text style={[s.num, { fontWeight: 600 }]}>{t("q.price")}</Text><Text style={[s.num, { fontWeight: 600 }]}>{t("q.total")}</Text></View>
      {q.lines.map((x, i) => <View key={i} style={{ ...row, paddingHorizontal: 8 }} wrap={false}><Text style={s.v}>{x.description}</Text><Text style={s.qty}>{fmtNumber(x.qty, l)}</Text><Text style={s.num}>{m(x.price)}</Text><Text style={s.num}>{m(x.qty * x.price)}</Text></View>)}
      <View style={{ ...row, borderColor: C.ink, borderTopWidth: 1.4, paddingHorizontal: 8 }} wrap={false}><Text style={[s.v, { fontWeight: 600, fontSize: 13 }]}>{t("q.total")}</Text><Text style={{ fontWeight: 600, fontSize: 13 }}>{m(q.total)}</Text></View></View>
    {([["p.included", q.included], ["p.excluded", q.excluded], ["q.terms", q.terms]] as const).filter((x) => x[1]).map(([k, v]) => <View key={k}><Text style={s.h2}>{t(k)}</Text><Text style={s.p}>{v}</Text></View>)}
    <Text style={[s.soft, { marginTop: 18 }]}>{t("q.decideText")}</Text>
  </Frame>);
}
export const pdfResponse = (b: Buffer, name: string, priv = true) => new Response(new Uint8Array(b), { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${name.replace(/[^\w.-]/g, "-")}"`, "cache-control": priv ? "private, no-store" : "public, max-age=300", "x-robots-tag": "noindex" } });
