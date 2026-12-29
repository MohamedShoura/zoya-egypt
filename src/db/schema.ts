import { boolean, index, integer, jsonb, pgTable, primaryKey, real, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const created = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updated = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date());

/** Staff who can sign in to the control center. */
export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  passwordHash: text("password_hash").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: created(),
});

/** Public customer logins. Kept apart from CRM profiles so an unverified e-mail never opens someone else's record. */
export const accounts = pgTable("accounts", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  favorites: jsonb("favorites").$type<string[]>().notNull().default([]),
  createdAt: created(),
});

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  kind: text("kind").notNull(),
  subjectId: text("subject_id").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/** All editable public content. `data` is validated against the type's Zod schema before every write. */
export const content = pgTable(
  "content",
  {
    id: id(),
    type: text("type").notNull(),
    slug: text("slug").notNull(),
    status: text("status").notNull().default("draft"),
    verification: text("verification").notNull().default("needs-approval"),
    sort: integer("sort").notNull().default(0),
    data: jsonb("data").$type<Record<string, unknown>>().notNull(),
    updatedBy: text("updated_by"),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [uniqueIndex("content_type_slug").on(t.type, t.slug), index("content_type_status").on(t.type, t.status)],
);

export const settings = pgTable("settings", { key: text("key").primaryKey(), value: jsonb("value").$type<Record<string, unknown>>().notNull(), updatedAt: updated() });

export const flags = pgTable("flags", {
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  enabled: boolean("enabled").notNull().default(false),
  evidence: text("evidence").notNull(),
  note: text("note").notNull().default(""),
});

export const customers = pgTable("customers", {
  id: id(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  company: text("company"),
  locale: text("locale").notNull().default("en"),
  notes: text("notes").notNull().default(""),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: created(),
});

export const leads = pgTable(
  "leads",
  {
    id: id(),
    ref: text("ref").notNull().unique(),
    token: text("token").notNull().unique(),
    kind: text("kind").notNull(),
    stage: text("stage").notNull().default("new"),
    customerId: text("customer_id").notNull().references(() => customers.id),
    accountId: text("account_id"),
    locale: text("locale").notNull().default("en"),
    source: text("source").notNull().default("direct"),
    destinations: jsonb("destinations").$type<string[]>().notNull().default([]),
    journeySlug: text("journey_slug"),
    startDate: text("start_date"),
    endDate: text("end_date"),
    travellers: integer("travellers"),
    budget: text("budget"),
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
    assignedTo: text("assigned_to"),
    lostReason: text("lost_reason"),
    followUpAt: timestamp("follow_up_at", { withTimezone: true }),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index("leads_stage").on(t.stage), index("leads_created").on(t.createdAt)],
);

export const activities = pgTable(
  "activities",
  {
    id: id(),
    leadId: text("lead_id").notNull().references(() => leads.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    body: text("body").notNull(),
    userId: text("user_id"),
    createdAt: created(),
  },
  (t) => [index("activities_lead").on(t.leadId)],
);

export type QuoteLine = { description: string; qty: number; cost: number; price: number };

export const quotations = pgTable("quotations", {
  id: id(),
  number: text("number").notNull().unique(),
  token: text("token").notNull().unique(),
  leadId: text("lead_id").notNull().references(() => leads.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  locale: text("locale").notNull().default("en"),
  currency: text("currency").notNull().default("EGP"),
  validUntil: text("valid_until").notNull(),
  status: text("status").notNull().default("draft"),
  /** Supplier cost and price per line. Costs never leave the server for roles without `margins:read`. */
  lines: jsonb("lines").$type<QuoteLine[]>().notNull().default([]),
  included: text("included").notNull().default(""),
  excluded: text("excluded").notNull().default(""),
  terms: text("terms").notNull().default(""),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdBy: text("created_by"),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: created(),
  updatedAt: updated(),
});

export const bookings = pgTable("bookings", {
  id: id(),
  ref: text("ref").notNull().unique(),
  leadId: text("lead_id").notNull().references(() => leads.id, { onDelete: "cascade" }),
  quotationId: text("quotation_id"),
  status: text("status").notNull().default("requested"),
  paymentStatus: text("payment_status").notNull().default("unpaid"),
  supplierStatus: text("supplier_status").notNull().default("pending"),
  startDate: text("start_date"),
  endDate: text("end_date"),
  currency: text("currency").notNull().default("EGP"),
  total: real("total").notNull().default(0),
  notes: text("notes").notNull().default(""),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: created(),
  updatedAt: updated(),
});

/** First-party, consented, anonymous events. No names, e-mails, phones or free text. */
export const events = pgTable(
  "events",
  { id: id(), name: text("name").notNull(), path: text("path").notNull().default(""), slug: text("slug"), locale: text("locale"), source: text("source"), visit: text("visit"), createdAt: created() },
  (t) => [index("events_name_created").on(t.name, t.createdAt)],
);

export const subscribers = pgTable("subscribers", { email: text("email").primaryKey(), locale: text("locale").notNull(), createdAt: created() });

export const media = pgTable("media", {
  id: id(),
  path: text("path").notNull().unique(),
  alt: jsonb("alt").$type<{ en: string; ar: string }>().notNull(),
  credit: text("credit").notNull().default(""),
  license: text("license").notNull().default(""),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  createdAt: created(),
});

export const audit = pgTable(
  "audit",
  { id: id(), userId: text("user_id"), actor: text("actor").notNull(), action: text("action").notNull(), entity: text("entity").notNull(), entityId: text("entity_id"), meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}), createdAt: created() },
  (t) => [index("audit_created").on(t.createdAt)],
);

export const rateLimits = pgTable("rate_limits", { key: text("key").notNull(), window: integer("window").notNull(), count: integer("count").notNull().default(0) }, (t) => [primaryKey({ columns: [t.key, t.window] })]);
