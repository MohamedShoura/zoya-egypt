import "server-only";
import type { Item } from "./content-types";
import { fold } from "./filter";
import { pick, type Locale } from "./locales";
import { rank } from "./recommend";
import { listContent, publicPrice } from "./site";
import type { Tag } from "./tags";

export type Card = { path: string; title: string; note: string };
export type ConciergeReply = { text: string; cards: Card[]; destinations: string[]; journey: string; quote: boolean };
export type Turn = { role: "user" | "assistant"; text: string };
export type Knowledge = { destinations: Item<"destination">[]; journeys: Item<"journey">[]; services: Item<"service">[]; faqs: Item<"faq">[] };

/** Everyday words, English and Arabic, mapped to the shared tags. */
const WORDS: Record<Tag, string> = {
  culture: "history culture temple museum pharaoh ancient pyramid تاريخ ثقافه معابد معبد متحف اثار فرعوني اهرامات", beach: "beach sea snorkel dive diving swim reef بحر شاطي شواطي غوص سباحه", adventure: "adventure hike trek climb safari مغامره مغامرات تسلق سفاري", desert: "desert dunes oasis camp camping صحراء واحه تخييم رمال", river: "nile cruise river boat felucca نيل النيل نيليه كروز باخره", romance: "honeymoon romantic couple wedding anniversary عسل رومانسي عروسين زواج", family: "family kids children child عائله عائلي اطفال اولاد اسره", luxury: "luxury luxurious premium five-star فخامه فاخر فاخره", wellness: "relax rest quiet wellness spa calm راحه استجمام هدوء استرخاء", city: "city shopping food museum مدينه مدن تسوق مطاعم", nature: "nature wildlife mountains stars eclipse طبيعه جبال نجوم كسوف", faith: "umrah hajj makkah mecca madinah عمره العمره حج الحج مكه المدينه", study: "school university students summer camp مدرسه مدارس جامعه طلاب طلبه", business: "company corporate conference team incentive meeting event business شركه شركات مؤتمر موتمر فريق حوافز اجتماع فعاليه",
};
const tokens = (s: string) => fold(s).split(/[^\p{L}\p{N}-]+/u).filter((w) => w.length > 1);
const has = (words: Set<string>, w: string) => words.has(w) || words.has(`ال${w}`) || words.has(`و${w}`) || words.has(`ل${w}`) || words.has(`ب${w}`);
const STOP = new Set(tokens("i a an the is are do you to in my of for what how can and when with me we it this that your على في من الى هل ما كيف عن انا مع هذا هذه اريد ان او the have need get"));

const SAY = {
  en: { price: "I can't quote a price here. Prices depend on dates, hotel and flights, so a consultant sends them in writing with everything that is included.", live: "I can't see live availability or confirm bookings. A consultant checks that for you.", found: "These could fit what you describe:", place: "Here is a good place to start:", none: "I don't have an approved answer to that. A ZOYA consultant can reply, or tell me the kind of trip, who is travelling and roughly when.", more: "Tell me who is travelling and roughly when, and I can pass it to a consultant.", quote: "Leave your name and one way to reach you. The conversation goes with the request, so you won't need to repeat it.", medical: "I can't give medical advice. Please ask your doctor about fitness to travel. A consultant can help with the travel arrangements themselves." },
  ar: { price: "لا أستطيع تحديد سعر هنا. السعر يعتمد على التواريخ والفندق والطيران، لذلك يرسله لك المستشار مكتوباً مع كل ما يشمله.", live: "لا يمكنني رؤية التوافر الفعلي أو تأكيد الحجوزات. المستشار يتحقق من ذلك لك.", found: "قد يناسبك مما وصفت:", place: "هذه بداية جيدة:", none: "ليست لديّ إجابة معتمدة عن هذا السؤال. يمكن لمستشار زويا الرد عليك، أو أخبرني بنوع الرحلة ومن سيسافر والموعد التقريبي.", more: "أخبرني من سيسافر والموعد التقريبي، وسأنقل طلبك إلى مستشار.", quote: "اترك اسمك ووسيلة للتواصل. سترفق المحادثة بالطلب حتى لا تعيد الشرح.", medical: "لا يمكنني تقديم نصيحة طبية. اسأل طبيبك عن ملاءمة السفر، ويمكن للمستشار مساعدتك في ترتيبات السفر نفسها." },
};
const cardJ = (j: Item<"journey">, l: Locale): Card => ({ path: `/journeys/${j.slug}`, title: pick(j.title, l), note: pick(j.summary, l) });
const cardD = (d: Item<"destination">, l: Locale): Card => ({ path: `/destinations/${d.slug}`, title: pick(d.name, l), note: pick(d.tagline, l) });

/** The names people really type: "Siwa" for Siwa Oasis, "Sharm" for Sharm El Sheikh. */
const short = (name: string) => { const n = fold(name).replace(/^ال/, ""), core = n.replace(/\b(oasis|islands?|national park)\b|واحه|جزر|جزيره/g, "").trim(); return [n, core, /^(sharm|شرم) /.exec(core)?.[1] ?? ""].filter((x) => x.length > 2); };

/** Works with no AI provider: matches the question to approved questions, places and journeys. It never composes facts. */
export function guided(l: Locale, turns: Turn[], k: Knowledge): ConciergeReply {
  const say = SAY[l];
  const q = turns.at(-1)!.text;
  const words = new Set(tokens(q));
  const all = new Set(turns.filter((t) => t.role === "user").flatMap((t) => tokens(t.text)));
  const hay = ` ${fold(q)} `;
  const hit = (list: string) => list.split(" ").some((w) => has(words, fold(w)));
  const named = (text: string) => k.destinations.filter((d) => [d.name.en, d.name.ar].some((n) => short(n).some((x) => fold(text).includes(x))));
  const places = named(q), before = named(turns.filter((t) => t.role === "user").map((t) => t.text).join(" "));
  const destinations = (places.length ? places : before).map((d) => d.slug);
  const base = { cards: [] as Card[], destinations, journey: "", quote: false };
  if (/\b(quote|quotation|request|book it|contact me|call me|human|agent|consultant)\b/.test(hay) || /(عرض سعر|تواصلوا|اتصلوا|موظف|مستشار|ارسل طلب|احجز)/.test(hay)) return { ...base, text: say.quote, quote: true };
  if (hit("medical pregnant pregnancy vaccine medicine disease surgery طبي حامل تطعيم دواء مرض جراحه")) return { ...base, text: say.medical };

  const wanted: Partial<Record<Tag, number>> = {};
  for (const [tag, list] of Object.entries(WORDS)) for (const w of new Set(tokens(list))) if (has(words, w)) wanted[tag as Tag] = (wanted[tag as Tag] ?? 0) + 2;
  const pool = places.length ? k.journeys.filter((j) => j.destinations.some((d) => destinations.includes(d))) : k.journeys;
  let js = Object.keys(wanted).length ? rank(pool, wanted, 3) : [];
  if (!js.length && places.length) js = pool.slice(0, 3);
  const cards = [...places.slice(0, 2).map((d) => cardD(d, l)), ...js.map((j) => cardJ(j, l))].slice(0, 4);

  const priced = hit("price cost much cheap expensive budget سعر اسعار تكلفه بكام كم تكلف ميزانيه");
  const live = hit("available availability confirm confirmed متاح متوفر توافر تاكيد");
  const mine = tokens(q).filter((w) => !STOP.has(w));
  const faq = k.faqs.map((f) => { const own = new Set([...tokens(f.q.en), ...tokens(f.q.ar)].filter((w) => !STOP.has(w))); const n = mine.filter((w) => own.has(w)).length; return { f, s: n / Math.max(2, Math.min(mine.length, 5)) }; }).sort((a, b) => b.s - a.s)[0];
  if (faq && faq.s >= 0.5) return { ...base, text: pick(faq.f.a, l), cards: faq.s < 0.99 ? cards : [], journey: js.length === 1 ? js[0].slug : "" };
  if (priced) return { ...base, text: say.price, cards, journey: js.length === 1 ? js[0].slug : "" };
  if (live) return { ...base, text: say.live, cards };
  if (cards.length) return { ...base, text: `${js.length ? say.found : say.place}`, cards, journey: js.length === 1 ? js[0].slug : "" };
  const service = k.services.find((s) => tokens(`${s.name.en} ${s.name.ar}`).some((w) => !STOP.has(w) && has(words, w)));
  if (service) return { ...base, text: pick(service.summary, l), cards: [{ path: `/services/${service.slug}`, title: pick(service.name, l), note: "" }] };
  if (turns.length > 1 && destinations.length && all.size > 3) return { ...base, text: say.more, quote: false };
  return { ...base, text: say.none };
}

export async function converse(l: Locale, turns: Turn[]): Promise<ConciergeReply> {
  const [destinations, journeys, services, faqs] = await Promise.all([listContent("destination"), listContent("journey"), listContent("service"), listContent("faq")]);
  const k = { destinations, journeys, services, faqs };
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const { askClaude } = await import("./concierge-ai");
      const r = await askClaude(turns, k);
      if (r) {
        const js = r.journeys.flatMap((s) => journeys.find((j) => j.slug === s) ?? []).slice(0, 3), ds = r.destinations.flatMap((s) => destinations.find((d) => d.slug === s) ?? []);
        return { text: r.reply, cards: [...js.map((j) => cardJ(j, l)), ...ds.slice(0, 2).map((d) => cardD(d, l))], destinations: ds.map((d) => d.slug), journey: js.length === 1 ? js[0].slug : "", quote: r.readyForConsultant };
      }
    } catch (e) {
      console.error("concierge: AI provider failed, using guided answers:", e instanceof Error ? e.message : e);
    }
  }
  return guided(l, turns, k);
}
/** The only facts the AI may use. Unverified prices are left out here, so it cannot repeat them. */
export function brief(k: Knowledge) {
  return JSON.stringify({
    destinations: k.destinations.map((d) => ({ slug: d.slug, name: d.name, about: d.intro.en, bestTime: d.bestTime.en, idealStay: d.idealStay.en, highlights: d.highlights.map((h) => h.en) })),
    journeys: k.journeys.map((j) => ({ slug: j.slug, title: j.title, summary: j.summary.en, places: j.destinations, days: j.days, nights: j.nights, included: j.included.map((x) => x.en), excluded: j.excluded.map((x) => x.en), startingPrice: publicPrice(j) ? `${j.priceFrom} ${j.currency}` : "on request" })),
    services: k.services.map((s) => ({ slug: s.slug, name: s.name, summary: s.summary.en })),
    faqs: k.faqs.map((f) => ({ q: f.q, a: f.a })),
  });
}
