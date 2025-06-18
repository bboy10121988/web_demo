import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertDictationSchema, insertPromptTemplateSchema } from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";
import multer from "multer";
import OpenAI from "openai";
import fs from "fs";
import path from "path";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

// Configure multer for audio file uploads
const upload = multer({ 
  dest: 'uploads/',
  fileFilter: (req, file, cb) => {
    // Accept all files for now - we'll validate based on filename extension
    cb(null, true);
  },
  limits: {
    fileSize: 25 * 1024 * 1024 // 25MB limit
  }
});

// Initialize OpenAI client
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "your-openai-api-key-here"
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Admin routes
  app.post('/api/admin/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      
      // Get current admin password from session or use default
      const currentAdminPassword = (req.session as any)?.adminPassword || '1234';
      
      // Simple admin authentication
      if (email === 'admin' && password === currentAdminPassword) {
        // Set admin session
        (req.session as any).isAdmin = true;
        res.json({ success: true, message: "Admin login successful" });
      } else {
        res.status(401).json({ message: "Invalid admin credentials" });
      }
    } catch (error) {
      console.error("Admin login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.get('/api/admin/users', async (req, res) => {
    try {
      // Check admin session
      if (!(req.session as any)?.isAdmin) {
        return res.status(401).json({ message: "Admin access required" });
      }

      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Update user password
  app.post('/api/admin/users/:userId/password', async (req, res) => {
    try {
      // Check admin session
      if (!(req.session as any)?.isAdmin) {
        return res.status(401).json({ message: "Admin access required" });
      }

      const { userId } = req.params;
      const { password } = req.body;

      if (!password) {
        return res.status(400).json({ message: "密碼不能為空" });
      }

      await storage.updateUserPassword(userId, password);
      res.json({ success: true, message: "密碼更新成功" });
    } catch (error) {
      console.error("Error updating user password:", error);
      res.status(500).json({ message: "密碼更新失敗" });
    }
  });

  // Update admin password
  app.post('/api/admin/change-password', async (req, res) => {
    try {
      // Check admin session
      if (!(req.session as any)?.isAdmin) {
        return res.status(401).json({ message: "Admin access required" });
      }

      const { currentPassword, newPassword } = req.body;

      // Get current admin password from session or use default
      const currentAdminPassword = (req.session as any)?.adminPassword || '1234';

      if (currentPassword !== currentAdminPassword) {
        return res.status(400).json({ message: "當前密碼錯誤" });
      }

      if (!newPassword) {
        return res.status(400).json({ message: "新密碼不能為空" });
      }

      // Update admin password in session
      (req.session as any).adminPassword = newPassword;
      
      res.json({ success: true, message: "管理員密碼更新成功" });
    } catch (error) {
      console.error("Error updating admin password:", error);
      res.status(500).json({ message: "管理員密碼更新失敗" });
    }
  });

  // User login route
  app.post('/api/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "電子郵件和密碼都是必填項目" });
      }

      // Find user by email
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "電子郵件或密碼錯誤" });
      }

      // Check password
      if (user.password !== password) {
        return res.status(401).json({ message: "電子郵件或密碼錯誤" });
      }

      // Set user session
      (req.session as any).user = {
        claims: { sub: user.id },
        access_token: "local_session",
        refresh_token: null,
        expires_at: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 7 days
      };

      res.json({ 
        success: true, 
        message: "登入成功",
        user: user 
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "登入失敗，請稍後再試" });
    }
  });

  // Registration route
  app.post('/api/register', async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "電子郵件和密碼都是必填項目" });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "此電子郵件已被註冊" });
      }

      // Create new user with a unique ID (timestamp-based)
      const userId = Date.now().toString();
      const newUser = await storage.upsertUser({
        id: userId,
        email: email,
        firstName: null,
        lastName: null,
        profileImageUrl: null,
        password: password,
      });

      // Set user session to automatically log them in
      (req.session as any).user = {
        claims: { sub: userId },
        access_token: "local_session",
        refresh_token: null,
        expires_at: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 7 days
      };

      res.json({ 
        success: true, 
        message: "帳號創立成功",
        user: newUser 
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "註冊失敗，請稍後再試" });
    }
  });
  
  // Dictation routes
  app.get("/api/dictations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const dictations = await storage.getDictations(userId);
      res.json(dictations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dictations" });
    }
  });

  app.get("/api/dictations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const dictation = await storage.getDictation(id);
      if (!dictation) {
        return res.status(404).json({ message: "Dictation not found" });
      }
      res.json(dictation);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dictation" });
    }
  });

  app.post("/api/dictations", async (req, res) => {
    try {
      const data = insertDictationSchema.parse(req.body);
      const dictation = await storage.createDictation(data);
      res.json(dictation);
    } catch (error) {
      res.status(400).json({ message: "Invalid dictation data" });
    }
  });

  app.patch("/api/dictations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      const dictation = await storage.updateDictation(id, updates);
      if (!dictation) {
        return res.status(404).json({ message: "Dictation not found" });
      }
      res.json(dictation);
    } catch (error) {
      res.status(500).json({ message: "Failed to update dictation" });
    }
  });

  app.delete("/api/dictations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteDictation(id);
      if (!deleted) {
        return res.status(404).json({ message: "Dictation not found" });
      }
      res.json({ message: "Dictation deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete dictation" });
    }
  });

  // Step 5 only transcription endpoint - completely isolated
  app.post("/api/transcribe-step5", upload.single('audio'), async (req, res) => {
    try {
      console.log('Step 5 transcribe request received');
      console.log('File:', req.file);
      
      if (!req.file) {
        console.log('No file found in step 5 request');
        return res.status(400).json({ message: "No audio file provided" });
      }

      // Convert audio to WAV format if needed
      let audioPath = req.file.path;
      let wavPath = null;
      
      if (req.file.mimetype.includes('webm') || req.file.originalname.includes('.webm')) {
        wavPath = audioPath + '.wav';
        
        try {
          await execAsync(`ffmpeg -i "${audioPath}" -ar 16000 -ac 1 -c:a pcm_s16le -f wav "${wavPath}" -y`);
          audioPath = wavPath;
          console.log('Step 5: Successfully converted webm to wav');
        } catch (conversionError) {
          console.error('Step 5: Audio conversion failed:', conversionError);
        }
      }

      // Transcribe audio using OpenAI Whisper
      const audioReadStream = fs.createReadStream(audioPath);
      const transcriptionResult = await openai.audio.transcriptions.create({
        file: audioReadStream,
        model: "whisper-1",
        language: "zh",
        prompt: "Voice input for AI feedback section",
      });

      console.log('Step 5: Transcription successful:', transcriptionResult.text);

      // Clean up uploaded files
      fs.unlinkSync(req.file.path);
      if (wavPath && fs.existsSync(wavPath)) {
        fs.unlinkSync(wavPath);
      }

      res.json({
        text: transcriptionResult.text,
        source: "step5" // Clear identification
      });
    } catch (error) {
      console.error("Step 5 transcription error:", error);
      res.status(500).json({ message: "Failed to transcribe step 5 audio" });
    }
  });

  // Transcription endpoint
  app.post("/api/transcribe", upload.single('audio'), async (req, res) => {
    try {
      console.log('Transcribe request received');
      console.log('Body:', req.body);
      console.log('File:', req.file);
      console.log('Files:', req.files);
      
      if (!req.file) {
        console.log('No file found in request');
        return res.status(400).json({ message: "No audio file provided" });
      }

      // Convert audio to WAV format if needed
      let finalAudioPath = req.file.path;
      let wavPath = null;
      
      if (req.file.mimetype.includes('webm') || req.file.originalname.includes('.webm')) {
        wavPath = req.file.path + '.wav';
        
        try {
          // Optimized ffmpeg for faster conversion
          await execAsync(`ffmpeg -i "${req.file.path}" -ar 16000 -ac 1 -c:a pcm_s16le -f wav "${wavPath}" -y`);
          finalAudioPath = wavPath;
          console.log('Successfully converted webm to wav');
        } catch (conversionError) {
          console.error('Audio conversion failed:', conversionError);
          // Use original file
          finalAudioPath = req.file.path;
        }
      }
      
      // For webm files, always use the converted wav file for better compatibility
      if (req.file.originalname.includes('.webm') && wavPath && fs.existsSync(wavPath)) {
        finalAudioPath = wavPath;
      }
      
      // Use OpenAI Whisper for transcription with optimizations
      // Always force use of converted WAV file for better compatibility
      if (req.file.originalname.includes('.webm')) {
        if (!wavPath || !fs.existsSync(wavPath)) {
          throw new Error('WAV conversion failed for webm file');
        }
        finalAudioPath = wavPath;
      }
      
      // Use the converted file directly with OpenAI
      const audioReadStream = fs.createReadStream(finalAudioPath);
      
      const transcriptionResult = await openai.audio.transcriptions.create({
        file: audioReadStream,
        model: "whisper-1",
      });

      console.log('Transcription successful:', transcriptionResult.text);

      // Clean up uploaded files
      fs.unlinkSync(req.file.path);
      if (wavPath && fs.existsSync(wavPath)) {
        fs.unlinkSync(wavPath);
      }

      res.json({
        text: transcriptionResult.text,
        duration: 0, // Whisper doesn't return duration in current API
        filename: req.file.originalname // Return filename to distinguish sources
      });
    } catch (error) {
      console.error("Transcription error:", error);
      res.status(500).json({ message: "Failed to transcribe audio" });
    }
  });

  // Combined transcription and report generation for speed
  app.post("/api/transcribe-and-generate", upload.single("audio"), async (req, res) => {
    try {
      console.log('Combined transcribe and generate request received');
      console.log('Body:', req.body);
      console.log('File:', req.file);
      
      if (!req.file) {
        console.log('No file found in combined request');
        return res.status(400).json({ message: "No audio file provided" });
      }
      
      const templateId = req.body.templateId ? parseInt(req.body.templateId) : undefined;
      const patientInfo = req.body.patientInfo ? JSON.parse(req.body.patientInfo) : {};

      // Convert audio to WAV format if needed
      let audioPath = req.file.path;
      let needsConversion = false;
      
      if (req.file.mimetype.includes('webm') || req.file.originalname.includes('.webm')) {
        needsConversion = true;
        const wavPath = audioPath + '.wav';
        
        try {
          await execAsync(`ffmpeg -i "${audioPath}" -ar 16000 -ac 1 -c:a pcm_s16le -f wav "${wavPath}" -y`);
          audioPath = wavPath;
          console.log('Successfully converted webm to wav');
        } catch (conversionError) {
          console.error('Audio conversion failed:', conversionError);
          needsConversion = false;
        }
      }

      const userId = req.user?.claims?.sub;
      
      // Get template and abbreviations in parallel with transcription
      const [transcriptionResult, templateResult, userAbbreviations] = await Promise.all([
        (async () => {
          const audioReadStream = fs.createReadStream(audioPath);
          return await openai.audio.transcriptions.create({
            file: audioReadStream,
            model: "whisper-1",
            language: "en",
            prompt: "Medical dictation, radiology report, clinical findings",
          });
        })(),
        templateId ? storage.getPromptTemplate(parseInt(templateId.toString()), userId) : Promise.resolve(null),
        storage.getAbbreviations(userId)
      ]);

      const transcription = transcriptionResult.text;
      let promptTemplate = "Generate a professional medical report based on this transcription:";
      
      console.log("Step 2 Template Selection - Template ID:", templateId);
      console.log("Step 2 Template Selection - Template Result:", templateResult ? templateResult.name : "null");
      
      // Handle AI selection for Step 2 audio processing
      if (templateId && templateId.toString() === "ai-selection") {
        // Get all available templates and use AI to select the best one
        const activeTemplates = await storage.getActivePromptTemplates(userId);
        
        if (activeTemplates.length > 0) {
          // Use AI to select the most appropriate template
          const templateDescriptions = activeTemplates.map(t => 
            `ID ${t.id}: ${t.name} - ${t.content.substring(0, 150)}...`
          ).join('\n');
          
          const selectionPrompt = `Analyze this medical transcription and select the most appropriate template:

Transcription: "${transcription}"

Available Templates:
${templateDescriptions}

Respond with only the template ID number that best matches the content and medical specialty of the transcription.`;

          try {
            const selectionResponse = await openai.chat.completions.create({
              model: "gpt-4o",
              messages: [
                { role: "system", content: "You are a medical AI assistant. Analyze the transcription and return only the ID number of the most suitable template." },
                { role: "user", content: selectionPrompt }
              ],
              temperature: 0.1,
              max_tokens: 10
            });

            const selectedTemplateId = parseInt(selectionResponse.choices[0].message.content?.trim() || "");
            
            if (!isNaN(selectedTemplateId)) {
              const selectedTemplate = activeTemplates.find(t => t.id === selectedTemplateId);
              if (selectedTemplate) {
                promptTemplate = selectedTemplate.content;
                console.log("Step 2 AI Selection - Selected template:", selectedTemplate.name);
              } else {
                // Fallback to first template
                promptTemplate = activeTemplates[0].content;
                console.log("Step 2 AI Selection - Fallback to first template:", activeTemplates[0].name);
              }
            } else {
              // Fallback to first template
              promptTemplate = activeTemplates[0].content;
              console.log("Step 2 AI Selection - Invalid AI response, fallback to first template:", activeTemplates[0].name);
            }
          } catch (selectionError) {
            console.error("Template selection failed, using first template:", selectionError);
            promptTemplate = activeTemplates[0].content;
          }
        } else {
          console.log("Step 2 AI Selection - No templates available, using default prompt");
        }
      } else if (templateResult) {
        promptTemplate = templateResult.content;
      }

      // Prepare abbreviation context for AI
      let abbreviationContext = "";
      if (userAbbreviations.length > 0) {
        const abbreviationList = userAbbreviations.map(abbr => 
          `"${abbr.abbreviation}" should be expanded to "${abbr.fullForm}"`
        ).join('\n');
        
        abbreviationContext = `\n\nIMPORTANT: The following abbreviations should be expanded in the report:\n${abbreviationList}\n\nWhen you encounter these abbreviations in the transcription, please expand them to their full forms in the generated report.`;
      }

      // Generate report immediately after transcription with template and abbreviations
      const systemPrompt = `${promptTemplate}${abbreviationContext}`;
      
      console.log("Step 2 Combined Generation - System Prompt Preview:", systemPrompt.substring(0, 200) + "...");
      console.log("Step 2 Combined Generation - Abbreviations count:", userAbbreviations.length);
      
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: transcriptionResult.text }
        ],
        temperature: 0.1,
        max_tokens: 800,
        top_p: 0.9
      });

      const reportText = response.choices[0].message.content || "";

      // Clean up files
      fs.unlinkSync(req.file.path);
      if (needsConversion && fs.existsSync(audioPath)) {
        fs.unlinkSync(audioPath);
      }

      res.json({
        transcription: transcriptionResult.text,
        report: reportText,
        usage: response.usage
      });
    } catch (error) {
      console.error("Combined processing error:", error);
      res.status(500).json({ message: "Failed to process audio and generate report" });
    }
  });

  // AI template selection endpoint
  app.post("/api/select-template", async (req, res) => {
    try {
      const { transcription } = req.body;
      
      if (!transcription) {
        return res.status(400).json({ message: "Transcription is required" });
      }

      // Get all available templates
      const templates = await storage.getActivePromptTemplates();
      
      if (templates.length === 0) {
        return res.status(400).json({ message: "No templates available" });
      }

      // Create a prompt for AI to analyze the transcription and select the best template
      const templateDescriptions = templates.map(t => 
        `ID ${t.id}: ${t.name} - ${t.content.substring(0, 150)}...`
      ).join('\n');
      
      const selectionPrompt = `Analyze this medical transcription and select the most appropriate template:

Transcription: "${transcription}"

Available Templates:
${templateDescriptions}

Respond with only the template ID number that best matches the content and medical specialty of the transcription.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: "You are a medical AI assistant. Analyze the transcription and return only the ID number of the most suitable template." },
          { role: "user", content: selectionPrompt }
        ],
        temperature: 0.1,
        max_tokens: 10
      });

      const selectedTemplateId = parseInt(response.choices[0].message.content?.trim() || "");
      
      if (isNaN(selectedTemplateId)) {
        // Fallback to first template if AI response is invalid
        return res.json({ templateId: templates[0].id, templateName: templates[0].name });
      }

      const selectedTemplate = templates.find(t => t.id === selectedTemplateId);
      
      if (!selectedTemplate) {
        // Fallback to first template if selected ID not found
        return res.json({ templateId: templates[0].id, templateName: templates[0].name });
      }

      res.json({ 
        templateId: selectedTemplate.id, 
        templateName: selectedTemplate.name 
      });
    } catch (error) {
      console.error("Template selection error:", error);
      res.status(500).json({ message: "Failed to select template" });
    }
  });

  // Report generation endpoint
  app.post("/api/generate-report", isAuthenticated, async (req, res) => {
    try {
      const { transcription, templateId, patientInfo, model = "gpt-4o" } = req.body;
      
      if (!transcription) {
        return res.status(400).json({ message: "Transcription text is required" });
      }

      const userId = req.user?.claims?.sub;
      
      // Get user's custom abbreviations
      const userAbbreviations = await storage.getAbbreviations(userId);
      
      let promptTemplate = "Generate a professional medical report based on this transcription:";
      
      if (templateId === "ai-selection") {
        // Get all available templates and use AI to select the best one
        const activeTemplates = await storage.getActivePromptTemplates(userId);
        
        if (activeTemplates.length > 0) {
          // Use AI to select the most appropriate template
          const templateDescriptions = activeTemplates.map(t => 
            `ID ${t.id}: ${t.name} - ${t.content.substring(0, 150)}...`
          ).join('\n');
          
          const selectionPrompt = `Analyze this medical transcription and select the most appropriate template:

Transcription: "${transcription}"

Available Templates:
${templateDescriptions}

Respond with only the template ID number that best matches the content and medical specialty of the transcription.`;

          try {
            const selectionResponse = await openai.chat.completions.create({
              model: "gpt-4o",
              messages: [
                { role: "system", content: "You are a medical AI assistant. Analyze the transcription and return only the ID number of the most suitable template." },
                { role: "user", content: selectionPrompt }
              ],
              temperature: 0.1,
              max_tokens: 10
            });

            const selectedTemplateId = parseInt(selectionResponse.choices[0].message.content?.trim() || "");
            
            if (!isNaN(selectedTemplateId)) {
              const selectedTemplate = activeTemplates.find(t => t.id === selectedTemplateId);
              if (selectedTemplate) {
                promptTemplate = selectedTemplate.content;
                console.log("Desktop AI Selection - Selected template:", selectedTemplate.name);
              } else {
                // Fallback to first template
                promptTemplate = activeTemplates[0].content;
                console.log("Desktop AI Selection - Fallback to first template:", activeTemplates[0].name);
              }
            } else {
              // Fallback to first template
              promptTemplate = activeTemplates[0].content;
              console.log("Desktop AI Selection - Invalid AI response, fallback to first template:", activeTemplates[0].name);
            }
          } catch (selectionError) {
            console.error("Template selection failed, using first template:", selectionError);
            promptTemplate = activeTemplates[0].content;
          }
        } else {
          console.log("Desktop AI Selection - No templates available, using default prompt");
        }
      } else if (templateId) {
        const templateIdNumber = parseInt(templateId);
        console.log("Manual Template Selection - Template ID:", templateIdNumber);
        const template = await storage.getPromptTemplate(templateIdNumber, userId);
        if (template) {
          console.log("Manual Template Selection - Found template:", template.name);
          promptTemplate = template.content;
        } else {
          console.log("Manual Template Selection - Template not found for ID:", templateIdNumber);
        }
      }

      // Prepare abbreviation context for AI
      let abbreviationContext = "";
      if (userAbbreviations.length > 0) {
        const abbreviationList = userAbbreviations.map(abbr => 
          `"${abbr.abbreviation}" should be expanded to "${abbr.fullForm}"`
        ).join('\n');
        
        abbreviationContext = `\n\nIMPORTANT: The following abbreviations should be expanded in the report:\n${abbreviationList}\n\nWhen you encounter these abbreviations in the transcription, please expand them to their full forms in the generated report.`;
      }

      // Use the template as-is without forcing any specific format, but add abbreviation context
      const systemPrompt = promptTemplate + abbreviationContext;

      // Use the selected model from the frontend, defaulting to gpt-4o
      const response = await openai.chat.completions.create({
        model: model,
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: transcription
          }
        ],
        temperature: 0.1, // Lower temperature for faster, more consistent responses
        max_tokens: 800, // Limit tokens to speed up generation
        top_p: 0.9 // Focus on most likely responses for speed
      });

      const reportText = response.choices[0].message.content || "";
      
      res.json({
        report: reportText,
        usage: response.usage
      });
    } catch (error) {
      console.error("Report generation error:", error);
      res.status(500).json({ message: "Failed to generate report" });
    }
  });

  // AI recheck endpoint
  app.post("/api/ai-recheck", async (req, res) => {
    try {
      const { reportContent, templateId, model = "gpt-4o", originalTranscription } = req.body;
      
      if (!reportContent) {
        return res.status(400).json({ message: "Report content is required" });
      }

      let promptTemplate = "Review and improve the following medical report, maintaining professional medical language and ensuring accuracy:";
      
      if (templateId) {
        const template = await storage.getPromptTemplate(templateId);
        if (template) {
          promptTemplate = `Based on the following template guidelines, review and improve this medical report:

Template Guidelines:
${template.content}

Please review the report below and improve it while maintaining the same format and structure. Focus on clarity, accuracy, and professional medical language:`;
        }
      }

      const systemPrompt = promptTemplate;
      const userContent = `Please review and improve the following medical report. Focus on:
- Medical accuracy and terminology
- Grammar and clarity
- Professional medical language
- Proper structure and formatting
- Consistency

Report to Review and Improve:
${reportContent}`;

      const response = await openai.chat.completions.create({
        model: model,
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: userContent
          }
        ],
        temperature: 0.1,
        max_tokens: 1000,
        top_p: 0.9
      });

      const improvedReport = response.choices[0].message.content || reportContent;
      
      res.json({
        improvedReport: improvedReport,
        usage: response.usage
      });
    } catch (error) {
      console.error("AI recheck error:", error);
      res.status(500).json({ message: "Failed to recheck report" });
    }
  });

  // AI feedback endpoint
  app.post("/api/ai-feedback", async (req, res) => {
    try {
      const { reportContent, feedback, templateId, model = "gpt-4o" } = req.body;

      if (!reportContent || !feedback) {
        return res.status(400).json({ message: "Report content and feedback are required" });
      }

      let promptTemplate = "You are a medical AI assistant. Improve medical reports based on user feedback while maintaining medical accuracy and professional standards.";
      
      if (templateId) {
        const template = await storage.getPromptTemplate(templateId);
        if (template) {
          promptTemplate = `You are a medical AI assistant. Use the following template guidelines to improve medical reports based on user feedback while maintaining medical accuracy and professional standards:

Template Guidelines:
${template.content}`;
        }
      }

      const systemPrompt = promptTemplate;
      const userContent = `Please improve the following medical report based on the specific feedback provided:

CURRENT REPORT:
${reportContent}

USER FEEDBACK:
${feedback}

Please revise the report according to the feedback while:
- Maintaining medical accuracy and professional terminology
- Following proper medical report structure
- Ensuring clinical relevance and clarity
- Keeping the same general format and essential information

Return only the improved report without any additional commentary.`;

      const response = await openai.chat.completions.create({
        model: model,
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: userContent
          }
        ],
        temperature: 0.3,
        max_tokens: 2000,
        top_p: 0.9
      });

      const improvedReport = response.choices[0].message.content || reportContent;
      
      res.json({
        improvedReport: improvedReport,
        usage: response.usage
      });
    } catch (error) {
      console.error("AI feedback error:", error);
      res.status(500).json({ message: "Failed to process feedback" });
    }
  });

  // AI modify prompt endpoint
  app.post("/api/ai-modify-prompt", async (req, res) => {
    try {
      const { templateId, instructions, model = "gpt-4o" } = req.body;

      if (!templateId || !instructions) {
        return res.status(400).json({ message: "Template ID and instructions are required" });
      }

      const template = await storage.getPromptTemplate(templateId);
      if (!template) {
        return res.status(404).json({ message: "Template not found" });
      }

      const systemPrompt = `You are a medical AI assistant specializing in medical report prompt templates. Your task is to modify existing medical prompt templates based on user instructions while maintaining medical accuracy and professional standards.

Guidelines:
- Keep the template focused on medical report generation
- Maintain professional medical terminology
- Ensure the template structure is clear and actionable
- Preserve essential medical reporting elements unless specifically asked to remove them
- Make the template suitable for AI-generated medical reports`;

      const userContent = `Please modify the following medical report prompt template based on the user's instructions:

CURRENT TEMPLATE:
Name: ${template.name}
Content: ${template.content}

USER INSTRUCTIONS:
${instructions}

Please provide a modified template that incorporates the user's instructions while maintaining medical reporting standards. Return only the modified template content without any additional commentary.`;

      const response = await openai.chat.completions.create({
        model: model,
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: userContent
          }
        ],
        temperature: 0.3,
        max_tokens: 1500,
        top_p: 0.9
      });

      const modifiedContent = response.choices[0].message.content || template.content;
      
      // Update the template in the database with user isolation
      // Check session user first
      const sessionUser = (req.session as any)?.user;
      let userId = sessionUser?.claims?.sub;
      
      // Fallback to req.user for Replit Auth
      if (!userId) {
        userId = req.user?.claims?.sub;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const updatedTemplate = await storage.updatePromptTemplate(templateId, {
        content: modifiedContent
      }, userId);

      if (!updatedTemplate) {
        return res.status(500).json({ message: "Failed to update template" });
      }

      res.json({
        templateName: template.name,
        modifiedContent: modifiedContent,
        usage: response.usage
      });
    } catch (error) {
      console.error("AI modify prompt error:", error);
      res.status(500).json({ message: "Failed to modify prompt template" });
    }
  });

  // Wizard prompt generation endpoint
  app.post('/api/generate-wizard-prompt', async (req, res) => {
    try {
      const { modality, bodyPart, clinicalHistory, findingsDetail, impressionStyle, structureFormat, templateType } = req.body;

      if (!modality || !bodyPart || !clinicalHistory || !findingsDetail || !impressionStyle || !structureFormat) {
        return res.status(400).json({ message: "All wizard fields are required" });
      }

      const prompt = `Create a medical report prompt template based on these specifications:

Imaging Modality: ${modality}
Body Part: ${bodyPart}
Clinical History: ${clinicalHistory}
Findings Detail Level: ${findingsDetail}
Impression Style: ${impressionStyle}
Structure Format: ${structureFormat}
${templateType ? `Custom Template Type: ${templateType}` : ''}

Please generate:
1. A descriptive name for this template (format: "${modality} ${bodyPart} Report Template")
2. A comprehensive prompt template that medical professionals can use to generate consistent, high-quality reports

The prompt should include clear instructions for:
- How to handle clinical history based on the selected preference
- The appropriate level of detail for findings
- The preferred impression style
- The structural format requirements

Make the prompt professional, medically accurate, and suitable for AI-assisted report generation.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: "You are a medical template creation specialist. Generate professional prompt templates for medical report generation based on user specifications. Respond with JSON containing 'name' and 'content' fields."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 1500,
        temperature: 0.3
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');

      if (!result.name || !result.content) {
        throw new Error("Invalid response format from AI");
      }

      res.json({
        name: result.name,
        content: result.content
      });

    } catch (error) {
      console.error("Wizard prompt generation error:", error);
      res.status(500).json({ 
        message: "Failed to generate prompt template",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Prompt template routes
  app.get("/api/prompt-templates", async (req: any, res) => {
    try {
      // Check session user first
      const sessionUser = (req.session as any)?.user;
      let userId = sessionUser?.claims?.sub;
      
      // Fallback to req.user for Replit Auth
      if (!userId) {
        userId = req.user?.claims?.sub;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      // Only return user's personal templates
      const templates = await storage.getPromptTemplates(userId);
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch prompt templates" });
    }
  });

  app.get("/api/prompt-templates/active", async (req: any, res) => {
    try {
      // Check session user first
      const sessionUser = (req.session as any)?.user;
      let userId = sessionUser?.claims?.sub;
      
      // Fallback to req.user for Replit Auth
      if (!userId) {
        userId = req.user?.claims?.sub;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      // Only return user's personal active templates
      const templates = await storage.getActivePromptTemplates(userId);
      res.json(templates);
    } catch (error) {
      console.error('Error fetching active templates:', error);
      res.status(500).json({ message: "Failed to fetch active templates" });
    }
  });

  app.post("/api/prompt-templates", async (req: any, res) => {
    try {
      // Check session user first
      const sessionUser = (req.session as any)?.user;
      let userId = sessionUser?.claims?.sub;
      
      // Fallback to req.user for Replit Auth
      if (!userId) {
        userId = req.user?.claims?.sub;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const data = insertPromptTemplateSchema.parse(req.body);
      const template = await storage.createPromptTemplate(data, userId);
      res.json(template);
    } catch (error) {
      res.status(400).json({ message: "Invalid template data" });
    }
  });

  app.patch("/api/prompt-templates/:id", async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      // Check session user first
      const sessionUser = (req.session as any)?.user;
      let userId = sessionUser?.claims?.sub;
      
      // Fallback to req.user for Replit Auth
      if (!userId) {
        userId = req.user?.claims?.sub;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const template = await storage.updatePromptTemplate(id, updates, userId);
      if (!template) {
        return res.status(404).json({ message: "Template not found" });
      }
      res.json(template);
    } catch (error) {
      res.status(500).json({ message: "Failed to update template" });
    }
  });

  app.delete("/api/prompt-templates/:id", async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Check session user first
      const sessionUser = (req.session as any)?.user;
      let userId = sessionUser?.claims?.sub;
      
      // Fallback to req.user for Replit Auth
      if (!userId) {
        userId = req.user?.claims?.sub;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const deleted = await storage.deletePromptTemplate(id, userId);
      if (!deleted) {
        return res.status(404).json({ message: "Template not found" });
      }
      res.json({ message: "Template deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete template" });
    }
  });

  // Admin endpoint to distribute system templates to all users
  app.post("/api/admin/distribute-templates", async (req, res) => {
    try {
      await storage.copySystemTemplatesToAllUsers();
      res.json({ message: "System templates distributed to all users successfully" });
    } catch (error) {
      console.error("Error distributing templates:", error);
      res.status(500).json({ message: "Failed to distribute templates" });
    }
  });

  // Abbreviation routes
  app.get("/api/abbreviations", async (req: any, res) => {
    try {
      // Check session user first
      const sessionUser = (req.session as any)?.user;
      let userId = sessionUser?.claims?.sub;
      
      // Fallback to req.user for Replit Auth
      if (!userId) {
        userId = req.user?.claims?.sub;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const abbreviations = await storage.getAbbreviations(userId);
      res.json(abbreviations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch abbreviations" });
    }
  });

  app.post("/api/abbreviations", async (req: any, res) => {
    try {
      console.log("Creating abbreviation with body:", req.body);
      
      // Check session user first
      const sessionUser = (req.session as any)?.user;
      let userId = sessionUser?.claims?.sub;
      
      // Fallback to req.user for Replit Auth
      if (!userId) {
        userId = req.user?.claims?.sub;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Validate request body
      if (!req.body.abbreviation || !req.body.fullForm) {
        return res.status(400).json({ message: "Abbreviation and fullForm are required" });
      }

      console.log("Creating abbreviation for user:", userId);
      const abbreviation = await storage.createAbbreviation(req.body, userId);
      console.log("Created abbreviation:", abbreviation);
      res.json(abbreviation);
    } catch (error) {
      console.error("Error creating abbreviation:", error);
      res.status(500).json({ message: "Failed to create abbreviation", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.patch("/api/abbreviations/:id", async (req: any, res) => {
    try {
      // Check session user first
      const sessionUser = (req.session as any)?.user;
      let userId = sessionUser?.claims?.sub;
      
      // Fallback to req.user for Replit Auth
      if (!userId) {
        userId = req.user?.claims?.sub;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const id = parseInt(req.params.id);
      const abbreviation = await storage.updateAbbreviation(id, req.body, userId);
      if (!abbreviation) {
        return res.status(404).json({ message: "Abbreviation not found" });
      }
      res.json(abbreviation);
    } catch (error) {
      res.status(500).json({ message: "Failed to update abbreviation" });
    }
  });

  app.delete("/api/abbreviations/:id", async (req: any, res) => {
    try {
      // Check session user first
      const sessionUser = (req.session as any)?.user;
      let userId = sessionUser?.claims?.sub;
      
      // Fallback to req.user for Replit Auth
      if (!userId) {
        userId = req.user?.claims?.sub;
      }
      
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const id = parseInt(req.params.id);
      const success = await storage.deleteAbbreviation(id, userId);
      if (!success) {
        return res.status(404).json({ message: "Abbreviation not found" });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete abbreviation" });
    }
  });

  const httpServer = createServer(app);
  
  // Store session data for synchronization
  const sessionData = new Map<string, { transcription: string; report: any; step: string }>();
  const sessionClients = new Map<string, Set<any>>();

  // SSE endpoint for desktop to receive updates
  app.get('/api/sync/:sessionId', (req, res) => {
    const sessionId = req.params.sessionId;
    
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control'
    });

    // Add client to session
    if (!sessionClients.has(sessionId)) {
      sessionClients.set(sessionId, new Set());
    }
    sessionClients.get(sessionId)!.add(res);

    // Send initial data if available
    if (sessionData.has(sessionId)) {
      const data = sessionData.get(sessionId)!;
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    }

    // Handle client disconnect
    req.on('close', () => {
      if (sessionClients.has(sessionId)) {
        sessionClients.get(sessionId)!.delete(res);
        if (sessionClients.get(sessionId)!.size === 0) {
          sessionClients.delete(sessionId);
          sessionData.delete(sessionId);
        }
      }
    });
  });

  // Sync endpoint for mobile to send updates
  app.post('/api/sync/:sessionId', (req, res) => {
    const sessionId = req.params.sessionId;
    const { transcription, report, step } = req.body;

    // Store session data
    sessionData.set(sessionId, { transcription, report, step });

    // Broadcast to all connected clients in this session
    if (sessionClients.has(sessionId)) {
      const clients = sessionClients.get(sessionId)!;
      const message = `data: ${JSON.stringify({ transcription, report, step })}\n\n`;
      
      clients.forEach(client => {
        try {
          client.write(message);
        } catch (error) {
          console.error('SSE write error:', error);
          clients.delete(client);
        }
      });
    }

    res.json({ success: true });
  });
  
  return httpServer;
}
