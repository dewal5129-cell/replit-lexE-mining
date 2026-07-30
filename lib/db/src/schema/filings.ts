import { pgTable, text, serial, timestamp, integer, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const regulatoryFilingsTable = pgTable("regulatory_filings", {
  id: serial("id").primaryKey(),
  matterId: integer("matter_id").notNull(),
  filingType: text("filing_type").notNull().default("license_application"),
  agency: text("agency").notNull().default("MMSD"),
  referenceNumber: text("reference_number"),
  filedAt: date("filed_at", { mode: "string" }),
  expectedResponseDate: date("expected_response_date", { mode: "string" }),
  receivedAt: date("received_at", { mode: "string" }),
  status: text("status").notNull().default("draft"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertRegulatoryFilingSchema = createInsertSchema(regulatoryFilingsTable).omit({ id: true, createdAt: true });
export type InsertRegulatoryFiling = z.infer<typeof insertRegulatoryFilingSchema>;
export type RegulatoryFiling = typeof regulatoryFilingsTable.$inferSelect;
