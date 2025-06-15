import { dictations, promptTemplates, type Dictation, type InsertDictation, type PromptTemplate, type InsertPromptTemplate } from "@shared/schema";

export interface IStorage {
  // Dictation methods
  getDictation(id: number): Promise<Dictation | undefined>;
  createDictation(dictation: InsertDictation): Promise<Dictation>;
  updateDictation(id: number, updates: Partial<Dictation>): Promise<Dictation | undefined>;
  getDictations(): Promise<Dictation[]>;
  deleteDictation(id: number): Promise<boolean>;

  // Prompt template methods
  getPromptTemplate(id: number): Promise<PromptTemplate | undefined>;
  createPromptTemplate(template: InsertPromptTemplate): Promise<PromptTemplate>;
  updatePromptTemplate(id: number, updates: Partial<PromptTemplate>): Promise<PromptTemplate | undefined>;
  getPromptTemplates(): Promise<PromptTemplate[]>;
  deletePromptTemplate(id: number): Promise<boolean>;
  getActivePromptTemplates(): Promise<PromptTemplate[]>;
}

export class MemStorage implements IStorage {
  private dictations: Map<number, Dictation>;
  private promptTemplates: Map<number, PromptTemplate>;
  private currentDictationId: number;
  private currentTemplateId: number;

  constructor() {
    this.dictations = new Map();
    this.promptTemplates = new Map();
    this.currentDictationId = 1;
    this.currentTemplateId = 1;
    this.initializeDefaultTemplates();
  }

  private initializeDefaultTemplates() {
    const defaultTemplates: InsertPromptTemplate[] = [
      {
        name: "Standard Radiology",
        description: "Standard radiology report template with clinical history, technique, findings, and impression",
        content: "Generate a professional radiology report with the following sections:\n\nCLINICAL HISTORY:\n[Summarize the clinical history from the dictation]\n\nTECHNIQUE:\n[Describe the imaging technique used]\n\nFINDINGS:\n[Detail all radiological findings]\n\nIMPRESSION:\n[Provide clinical impression and recommendations]\n\nEnsure the report is medically accurate and follows standard radiology reporting conventions.",
        category: "radiology",
        isActive: true
      },
      {
        name: "Chest CT Template",
        description: "Specialized template for chest CT scans",
        content: "Generate a chest CT report focusing on pulmonary and cardiac findings:\n\nCLINICAL HISTORY:\n[Patient presentation and clinical question]\n\nTECHNIQUE:\n[CT technique including contrast administration]\n\nFINDINGS:\n- Lungs: [Describe lung parenchyma, pleura]\n- Heart: [Cardiac size and contour]\n- Mediastinum: [Mediastinal structures]\n- Bones: [Visible osseous structures]\n\nIMPRESSION:\n[Clinical impression with specific recommendations]",
        category: "radiology",
        isActive: true
      },
      {
        name: "MRI Brain Template",
        description: "Template for brain MRI reports with neurological focus",
        content: "Generate a comprehensive brain MRI report:\n\nCLINICAL HISTORY:\n[Neurological symptoms and clinical question]\n\nTECHNIQUE:\n[MRI sequences and contrast information]\n\nFINDINGS:\n- Brain parenchyma: [White and gray matter assessment]\n- Ventricles: [Size and configuration]\n- Extra-axial spaces: [CSF spaces]\n- Vascular: [Major vessels if visible]\n\nIMPRESSION:\n[Neurological impression and follow-up recommendations]",
        category: "radiology",
        isActive: true
      }
    ];

    defaultTemplates.forEach(template => {
      this.createPromptTemplate(template);
    });
  }

  async getDictation(id: number): Promise<Dictation | undefined> {
    return this.dictations.get(id);
  }

  async createDictation(insertDictation: InsertDictation): Promise<Dictation> {
    const id = this.currentDictationId++;
    const dictation: Dictation = {
      ...insertDictation,
      id,
      createdAt: new Date()
    };
    this.dictations.set(id, dictation);
    return dictation;
  }

  async updateDictation(id: number, updates: Partial<Dictation>): Promise<Dictation | undefined> {
    const existing = this.dictations.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...updates };
    this.dictations.set(id, updated);
    return updated;
  }

  async getDictations(): Promise<Dictation[]> {
    return Array.from(this.dictations.values()).sort((a, b) => 
      new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
    );
  }

  async deleteDictation(id: number): Promise<boolean> {
    return this.dictations.delete(id);
  }

  async getPromptTemplate(id: number): Promise<PromptTemplate | undefined> {
    return this.promptTemplates.get(id);
  }

  async createPromptTemplate(insertTemplate: InsertPromptTemplate): Promise<PromptTemplate> {
    const id = this.currentTemplateId++;
    const template: PromptTemplate = {
      ...insertTemplate,
      id,
      createdAt: new Date(),
      lastUsed: null
    };
    this.promptTemplates.set(id, template);
    return template;
  }

  async updatePromptTemplate(id: number, updates: Partial<PromptTemplate>): Promise<PromptTemplate | undefined> {
    const existing = this.promptTemplates.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...updates };
    this.promptTemplates.set(id, updated);
    return updated;
  }

  async getPromptTemplates(): Promise<PromptTemplate[]> {
    return Array.from(this.promptTemplates.values()).sort((a, b) => 
      new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
    );
  }

  async deletePromptTemplate(id: number): Promise<boolean> {
    return this.promptTemplates.delete(id);
  }

  async getActivePromptTemplates(): Promise<PromptTemplate[]> {
    return Array.from(this.promptTemplates.values())
      .filter(template => template.isActive)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }
}

export const storage = new MemStorage();
