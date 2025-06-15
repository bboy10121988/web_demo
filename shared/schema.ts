import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const dictations = pgTable("dictations", {
  id: serial("id").primaryKey(),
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
  name: text("name").notNull(),
  description: text("description"),
  content: text("content").notNull(),
  category: text("category").default("radiology"),
  isActive: boolean("is_active").default(true),
  lastUsed: timestamp("last_used"),
  createdAt: timestamp("created_at").defaultNow()
});

export const insertDictationSchema = createInsertSchema(dictations).omit({
  id: true,
  createdAt: true
});

export const insertPromptTemplateSchema = createInsertSchema(promptTemplates).omit({
  id: true,
  createdAt: true,
  lastUsed: true
});

export type InsertDictation = z.infer<typeof insertDictationSchema>;
export type Dictation = typeof dictations.$inferSelect;
export type InsertPromptTemplate = z.infer<typeof insertPromptTemplateSchema>;
export type PromptTemplate = typeof promptTemplates.$inferSelect;
