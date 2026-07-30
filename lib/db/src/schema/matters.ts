import { pgTable, text, serial, timestamp, integer, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const mattersTable = pgTable("matters", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  matterType: text("matter_type").notNull().default("licensing"),
  mineralType: text("mineral_type").notNull().default("other"),
  licenseType: text("license_type").notNull().default("mining_lease"),
  state: text("state"),
  localGovernment: text("local_government"),
  coordinateArea: text("coordinate_area"),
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
