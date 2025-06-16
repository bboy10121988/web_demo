import {
  dictations,
  promptTemplates,
  users,
  type Dictation,
  type InsertDictation,
  type PromptTemplate,
  type InsertPromptTemplate,
  type User,
  type UpsertUser,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Dictation methods
  getDictation(id: number, userId?: string): Promise<Dictation | undefined>;
  createDictation(dictation: InsertDictation, userId: string): Promise<Dictation>;
  updateDictation(id: number, updates: Partial<Dictation>, userId: string): Promise<Dictation | undefined>;
  getDictations(userId: string): Promise<Dictation[]>;
  deleteDictation(id: number, userId: string): Promise<boolean>;

  // Prompt template methods
  getPromptTemplate(id: number, userId?: string): Promise<PromptTemplate | undefined>;
  createPromptTemplate(template: InsertPromptTemplate, userId: string): Promise<PromptTemplate>;
  updatePromptTemplate(id: number, updates: Partial<PromptTemplate>, userId: string): Promise<PromptTemplate | undefined>;
  getPromptTemplates(userId: string): Promise<PromptTemplate[]>;
  deletePromptTemplate(id: number, userId: string): Promise<boolean>;
  getActivePromptTemplates(userId: string): Promise<PromptTemplate[]>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    this.initializeDefaultTemplates();
  }

  private async initializeDefaultTemplates() {
    // Templates are now handled per-user, no global default templates needed
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getDictation(id: number): Promise<Dictation | undefined> {
    const [dictation] = await db.select().from(dictations).where(eq(dictations.id, id));
    return dictation;
  }

  async createDictation(insertDictation: InsertDictation): Promise<Dictation> {
    const [dictation] = await db
      .insert(dictations)
      .values(insertDictation)
      .returning();
    return dictation;
  }

  async updateDictation(id: number, updates: Partial<Dictation>): Promise<Dictation | undefined> {
    const [dictation] = await db
      .update(dictations)
      .set(updates)
      .where(eq(dictations.id, id))
      .returning();
    return dictation;
  }

  async getDictations(): Promise<Dictation[]> {
    return await db.select().from(dictations).orderBy(dictations.createdAt);
  }

  async deleteDictation(id: number): Promise<boolean> {
    const result = await db.delete(dictations).where(eq(dictations.id, id));
    return result.rowCount! > 0;
  }

  async getPromptTemplate(id: number): Promise<PromptTemplate | undefined> {
    const [template] = await db.select().from(promptTemplates).where(eq(promptTemplates.id, id));
    return template;
  }

  async createPromptTemplate(insertTemplate: InsertPromptTemplate): Promise<PromptTemplate> {
    const [template] = await db
      .insert(promptTemplates)
      .values({
        ...insertTemplate,
        isActive: true,
        updatedAt: new Date()
      })
      .returning();
    return template;
  }

  async updatePromptTemplate(id: number, updates: Partial<PromptTemplate>): Promise<PromptTemplate | undefined> {
    const [template] = await db
      .update(promptTemplates)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(eq(promptTemplates.id, id))
      .returning();
    return template;
  }

  async getPromptTemplates(): Promise<PromptTemplate[]> {
    return await db.select().from(promptTemplates).orderBy(promptTemplates.createdAt);
  }

  async deletePromptTemplate(id: number): Promise<boolean> {
    const result = await db.delete(promptTemplates).where(eq(promptTemplates.id, id));
    return result.rowCount! > 0;
  }

  async getActivePromptTemplates(): Promise<PromptTemplate[]> {
    return await db.select().from(promptTemplates).where(eq(promptTemplates.isActive, true));
  }
}

export const storage = new DatabaseStorage();