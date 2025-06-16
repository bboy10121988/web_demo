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
    try {
      // Check if templates already exist
      const existingTemplates = await db.select().from(promptTemplates).limit(1);
      if (existingTemplates.length > 0) {
        return; // Templates already initialized
      }

      const defaultTemplates = [
        {
          name: "Standard Radiology",
          content: `作為專業的放射科醫師，請根據以下語音轉錄內容，生成結構化的放射科報告。

轉錄內容：{{transcription}}

請以繁體中文生成包含以下部分的專業放射科報告：
1. 檢查項目與方法
2. 影像發現
3. 結論與建議

報告格式要求：
- 使用專業醫學術語
- 條理清晰，邏輯性強
- 如有異常發現，請明確指出
- 提供臨床建議（如需要）`,
          isActive: true
        },
        {
          name: "CT Scan Report",
          content: `Generate a professional CT scan report based on the following transcription:

Transcription: {{transcription}}

Please provide a comprehensive CT scan report including:
1. Clinical History
2. Technique
3. Findings
4. Impression

Format requirements:
- Use standard medical terminology
- Be clear and concise
- Highlight any abnormal findings
- Provide clinical recommendations if applicable`,
          isActive: true
        },
        {
          name: "MRI Report Template", 
          content: `Create a detailed MRI report from the following transcribed dictation:

Transcription: {{transcription}}

Structure the report with:
1. Clinical Information
2. MRI Technique and Sequences
3. Detailed Findings
4. Summary and Recommendations

Requirements:
- Professional medical language
- Systematic approach to findings
- Clear identification of normal vs abnormal
- Appropriate follow-up recommendations`,
          isActive: true
        }
      ];

      for (const template of defaultTemplates) {
        await db.insert(promptTemplates).values(template);
      }
    } catch (error) {
      console.error('Error initializing default templates:', error);
    }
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