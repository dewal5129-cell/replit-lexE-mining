import { pgTable, text, serial, timestamp, integer, date, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const mattersTable = pgTable("matters", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),

  // ── Practice category ──────────────────────────────────────────────
  // mining | mediation | arbitration | general
  matterCategory: text("matter_category").notNull().default("mining"),

  // ── Mining-specific fields (nullable for ADR matters) ──────────────
  matterType: text("matter_type").notNull().default("licensing"),
  mineralType: text("mineral_type"),
  licenseType: text("license_type"),
  state: text("state"),
  localGovernment: text("local_government"),
  coordinateArea: text("coordinate_area"),

  // ── ADR-specific fields (nullable for mining matters) ──────────────
  // Parties
  claimantName: text("claimant_name"),
  respondentName: text("respondent_name"),
  // Dispute value
  disputeValue: numeric("dispute_value", { precision: 18, scale: 2 }),
  disputeCurrency: text("dispute_currency").default("NGN"),
  // Seat & law
  seat: text("seat"),           // e.g. Lagos, London, Abuja
  governingLaw: text("governing_law"),  // e.g. Nigerian Law
  // Institution & rules
  adrInstitution: text("adr_institution"),  // e.g. ICAMA, LCA, ICC, LCIA, NCIA, ad hoc
  adrRules: text("adr_rules"),              // e.g. ICAMA Rules 2020, UNCITRAL, ICC Rules

  // ── Common workflow fields ─────────────────────────────────────────
  stage: text("stage").notNull().default("intake"),
  status: text("status").notNull().default("active"),
  leadAttorneyId: integer("lead_attorney_id"),
  priority: text("priority").notNull().default("medium"),
  openedAt: date("opened_at", { mode: "string" }).notNull().$defaultFn(() => new Date().toISOString().split("T")[0]),
  expectedCloseDate: date("expected_close_date", { mode: "string" }),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMatterSchema = createInsertSchema(mattersTable).omit({ id: true, createdAt: true, closedAt: true });
export type InsertMatter = z.infer<typeof insertMatterSchema>;
export type Matter = typeof mattersTable.$inferSelect;
