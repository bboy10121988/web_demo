import {
  dictations,
  promptTemplates,
  abbreviations,
  users,
  type Dictation,
  type InsertDictation,
  type PromptTemplate,
  type InsertPromptTemplate,
  type Abbreviation,
  type InsertAbbreviation,
  type User,
  type UpsertUser,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or } from "drizzle-orm";

export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  getUserByEmail(email: string): Promise<User | undefined>;
  updateUserPassword(userId: string, password: string): Promise<void>;

  // Dictation methods
  getDictation(id: number, userId?: string): Promise<Dictation | undefined>;
  createDictation(dictation: InsertDictation, userId: string): Promise<Dictation>;
  updateDictation(id: number, updates: Partial<Dictation>, userId: string): Promise<Dictation | undefined>;
  getDictations(userId: string): Promise<Dictation[]>;
  deleteDictation(id: number, userId: string): Promise<boolean>;

  // Prompt template methods
  getPromptTemplate(id: number, userId?: string): Promise<PromptTemplate | undefined>;
  createPromptTemplate(template: InsertPromptTemplate, userId: string): Promise<PromptTemplate>;
  updatePromptTemplate(id: number, updates: Partial<PromptTemplate>, userId?: string): Promise<PromptTemplate | undefined>;
  getPromptTemplates(userId: string): Promise<PromptTemplate[]>;
  deletePromptTemplate(id: number, userId?: string): Promise<boolean>;
  getActivePromptTemplates(userId: string): Promise<PromptTemplate[]>;

  // Abbreviation methods
  getAbbreviation(id: number, userId: string): Promise<Abbreviation | undefined>;
  createAbbreviation(abbreviation: InsertAbbreviation, userId: string): Promise<Abbreviation>;
  updateAbbreviation(id: number, updates: Partial<Abbreviation>, userId: string): Promise<Abbreviation | undefined>;
  getAbbreviations(userId: string): Promise<Abbreviation[]>;
  deleteAbbreviation(id: number, userId: string): Promise<boolean>;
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
    
    // Check if this is a new user (first time login)
    const existingTemplates = await db.select().from(promptTemplates)
      .where(eq(promptTemplates.userId, userData.id))
      .limit(1);
    
    if (existingTemplates.length === 0) {
      // New user - copy system templates to their account
      await this.copySystemTemplatesToUser(userData.id);
    }
    
    return user;
  }

  private async copySystemTemplatesToUser(userId: string): Promise<void> {
    try {
      // Get all active system templates
      const systemTemplates = await db.select().from(promptTemplates)
        .where(eq(promptTemplates.userId, 'system'));
      
      // Copy each template to the new user
      for (const template of systemTemplates) {
        await db.insert(promptTemplates).values({
          name: template.name,
          content: template.content,
          userId: userId,
          isActive: template.isActive,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
      
      console.log(`Copied ${systemTemplates.length} system templates to user ${userId}`);
    } catch (error) {
      console.error('Error copying system templates to new user:', error);
    }
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async updateUserPassword(userId: string, password: string): Promise<void> {
    await db.update(users)
      .set({ password: password, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async getDictation(id: number, userId?: string): Promise<Dictation | undefined> {
    const conditions = userId 
      ? and(eq(dictations.id, id), eq(dictations.userId, userId))
      : eq(dictations.id, id);
    const [dictation] = await db.select().from(dictations).where(conditions);
    return dictation;
  }

  async createDictation(insertDictation: InsertDictation, userId: string): Promise<Dictation> {
    const [dictation] = await db
      .insert(dictations)
      .values({ ...insertDictation, userId })
      .returning();
    return dictation;
  }

  async updateDictation(id: number, updates: Partial<Dictation>, userId: string): Promise<Dictation | undefined> {
    const [dictation] = await db
      .update(dictations)
      .set(updates)
      .where(and(eq(dictations.id, id), eq(dictations.userId, userId)))
      .returning();
    return dictation;
  }

  async getDictations(userId: string): Promise<Dictation[]> {
    return await db.select().from(dictations)
      .where(eq(dictations.userId, userId))
      .orderBy(desc(dictations.createdAt));
  }

  async deleteDictation(id: number, userId: string): Promise<boolean> {
    const result = await db.delete(dictations)
      .where(and(eq(dictations.id, id), eq(dictations.userId, userId)));
    return result.rowCount! > 0;
  }

  async getPromptTemplate(id: number, userId?: string): Promise<PromptTemplate | undefined> {
    const conditions = userId 
      ? and(eq(promptTemplates.id, id), eq(promptTemplates.userId, userId))
      : eq(promptTemplates.id, id);
    const [template] = await db.select().from(promptTemplates).where(conditions);
    return template;
  }

  async createPromptTemplate(insertTemplate: InsertPromptTemplate, userId: string): Promise<PromptTemplate> {
    const [template] = await db
      .insert(promptTemplates)
      .values({
        ...insertTemplate,
        userId,
        isActive: true,
        updatedAt: new Date()
      })
      .returning();
    return template;
  }

  async updatePromptTemplate(id: number, updates: Partial<PromptTemplate>, userId?: string): Promise<PromptTemplate | undefined> {
    if (!userId) {
      return undefined;
    }

    // Only allow users to update their own templates
    const [template] = await db
      .update(promptTemplates)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(and(eq(promptTemplates.id, id), eq(promptTemplates.userId, userId)))
      .returning();
    return template;
  }

  async getPromptTemplates(userId: string): Promise<PromptTemplate[]> {
    return await db.select().from(promptTemplates)
      .where(eq(promptTemplates.userId, userId))
      .orderBy(promptTemplates.createdAt);
  }

  async deletePromptTemplate(id: number, userId?: string): Promise<boolean> {
    if (!userId) {
      return false; // Cannot delete without user context
    }
    
    // Only allow users to delete their own templates
    const result = await db.delete(promptTemplates)
      .where(and(eq(promptTemplates.id, id), eq(promptTemplates.userId, userId)));
    return result.rowCount! > 0;
  }

  async getActivePromptTemplates(userId: string): Promise<PromptTemplate[]> {
    // Each user only sees their own personal templates (copies of system templates)
    return await db.select().from(promptTemplates)
      .where(and(eq(promptTemplates.isActive, true), eq(promptTemplates.userId, userId)))
      .orderBy(promptTemplates.name);
  }

  // Admin function to copy system templates to all existing users
  async copySystemTemplatesToAllUsers(): Promise<void> {
    try {
      // Get all users
      const allUsers = await db.select().from(users);
      
      // Get system templates
      const systemTemplates = await db.select().from(promptTemplates)
        .where(eq(promptTemplates.userId, 'system'));
      
      let copiedCount = 0;
      
      for (const user of allUsers) {
        // Check if user already has templates
        const existingTemplates = await db.select().from(promptTemplates)
          .where(eq(promptTemplates.userId, user.id))
          .limit(1);
        
        if (existingTemplates.length === 0) {
          // Copy templates to this user
          for (const template of systemTemplates) {
            await db.insert(promptTemplates).values({
              name: template.name,
              content: template.content,
              userId: user.id,
              isActive: template.isActive,
              createdAt: new Date(),
              updatedAt: new Date()
            });
          }
          copiedCount++;
        }
      }
      
      console.log(`Copied system templates to ${copiedCount} existing users`);
    } catch (error) {
      console.error('Error copying system templates to all users:', error);
    }
  }

  // Abbreviation methods
  async getAbbreviation(id: number, userId: string): Promise<Abbreviation | undefined> {
    const [abbreviation] = await db.select().from(abbreviations).where(and(eq(abbreviations.id, id), eq(abbreviations.userId, userId)));
    return abbreviation;
  }

  async createAbbreviation(insertAbbreviation: InsertAbbreviation, userId: string): Promise<Abbreviation> {
    const [abbreviation] = await db
      .insert(abbreviations)
      .values({
        ...insertAbbreviation,
        userId,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();
    return abbreviation;
  }

  async updateAbbreviation(id: number, updates: Partial<Abbreviation>, userId: string): Promise<Abbreviation | undefined> {
    const [abbreviation] = await db
      .update(abbreviations)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(and(eq(abbreviations.id, id), eq(abbreviations.userId, userId)))
      .returning();
    return abbreviation;
  }

  async getAbbreviations(userId: string): Promise<Abbreviation[]> {
    return await db.select().from(abbreviations).where(eq(abbreviations.userId, userId)).orderBy(abbreviations.abbreviation);
  }

  async deleteAbbreviation(id: number, userId: string): Promise<boolean> {
    const result = await db.delete(abbreviations).where(and(eq(abbreviations.id, id), eq(abbreviations.userId, userId)));
    return (result.rowCount || 0) > 0;
  }
}

export const storage = new DatabaseStorage();