import { pgTable, text, serial, integer, boolean, timestamp, jsonb, varchar, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  password: varchar("password"), // For email/password authentication
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const dictations = pgTable("dictations", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  audioFile: text("audio_file"),
  transcription: text("transcription"),
  originalTranscription: text("original_transcription"),
  reportContent: text("report_content"),
  patientId: text("patient_id"),
  studyType: text("study_type"),
  priority: text("priority").default("routine"),
  templateId: integer("template_id"),
  status: text("status").default("recording"), // recording, transcribing, generating, completed
  createdAt: timestamp("created_at").defaultNow(),
  metadata: jsonb("metadata")
});

export const promptTemplates = pgTable("prompt_templates", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  content: text("content").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

export const abbreviations = pgTable("abbreviations", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  abbreviation: text("abbreviation").notNull(),
  fullForm: text("full_form").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

export const insertDictationSchema = createInsertSchema(dictations).omit({
  id: true,
  createdAt: true,
  userId: true
});

export const insertPromptTemplateSchema = createInsertSchema(promptTemplates).omit({
  id: true,
  createdAt: true,
  userId: true
});

export const insertAbbreviationSchema = createInsertSchema(abbreviations).omit({
  id: true,
  createdAt: true,
  userId: true
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertDictation = z.infer<typeof insertDictationSchema>;
export type Dictation = typeof dictations.$inferSelect;
export type InsertPromptTemplate = z.infer<typeof insertPromptTemplateSchema>;
export type PromptTemplate = typeof promptTemplates.$inferSelect;
export type InsertAbbreviation = z.infer<typeof insertAbbreviationSchema>;
export type Abbreviation = typeof abbreviations.$inferSelect;
