import "server-only";
import { createHmac } from "node:crypto";

type Payload = { ref: string; kind: string; locale: string; name: string; email: string | null; phone: string | null; destinations: string[]; journey: string | null; travellers: number | null; startDate: string | null };

/** E-mail (SMTP) and signed webhook (n8n, Make, any CRM). Each runs only when configured. */
export async function notifyNewLead(p: Payload) {
  const jobs: Promise<unknown>[] = [];
  const { SMTP_URL, MAIL_FROM, MAIL_TO_SALES, LEAD_WEBHOOK_URL, LEAD_WEBHOOK_SECRET } = process.env;
  if (SMTP_URL && MAIL_FROM && MAIL_TO_SALES) {
    const { createTransport } = await import("nodemailer");
    jobs.push(createTransport(SMTP_URL).sendMail({ from: MAIL_FROM, to: MAIL_TO_SALES, subject: `New ${p.kind} request ${p.ref}`, text: `Reference: ${p.ref}\nName: ${p.name}\nJourney: ${p.journey ?? "-"}\nDestinations: ${p.destinations.join(", ") || "-"}\nTravellers: ${p.travellers ?? "-"}\nStart: ${p.startDate ?? "-"}\n\nOpen the control center to reply.` }));
  }
  if (LEAD_WEBHOOK_URL && LEAD_WEBHOOK_SECRET) {
    const body = JSON.stringify({ event: "lead.created", at: new Date().toISOString(), lead: p });
    jobs.push(
      fetch(LEAD_WEBHOOK_URL, { method: "POST", body, headers: { "content-type": "application/json", "x-zoya-signature": createHmac("sha256", LEAD_WEBHOOK_SECRET).update(body).digest("hex") }, signal: AbortSignal.timeout(8000) }).then((r) => {
        if (!r.ok) throw new Error(`webhook answered ${r.status}`);
      }),
    );
  }
  const failed = (await Promise.allSettled(jobs)).filter((r) => r.status === "rejected");
  if (failed.length) throw new Error(failed.map((f) => String((f as PromiseRejectedResult).reason?.message ?? "error")).join("; "));
}
