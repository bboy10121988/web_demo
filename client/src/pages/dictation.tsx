import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/useWebSocket";

import RecordingInterface from "@/components/recording-interface";
import TranscriptionPanel from "@/components/transcription-panel";
import ReportPanel from "@/components/report-panel";
import AIFeedbackSection from "@/components/ai-feedback-section";
import PromptManagement from "@/components/prompt-management";
import TextInputSection from "@/components/text-input-section";
import QRCodeGenerator from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StopCircle, Wand2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { PromptTemplate, InsertPromptTemplate } from "@shared/schema";

export default function DictationPage() {
  const [currentStep, setCurrentStep] = useState<"recording" | "transcribing" | "generating" | "completed">("recording");
  const [selectedTemplate, setSelectedTemplate] = useState<string | undefined>("ai-selection");
  const [selectedModel, setSelectedModel] = useState<string>("gpt-4o");
  const [transcription, setTranscription] = useState("");
  const [reportContent, setReportContent] = useState<any>(null);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [sessionId] = useState(() => Math.random().toString(36).substring(7));
  const { toast } = useToast();

  // WebSocket connection for syncing with mobile
  const { isConnected, onUpdate } = useWebSocket(sessionId);

  useEffect(() => {
    onUpdate((data) => {
      console.log('Desktop received sync data:', data);
      if (data.transcription) {
        setTranscription(data.transcription);
        console.log('Updated transcription:', data.transcription);
      }
      if (data.report) {
        setReportContent(data.report);
        console.log('Updated report:', data.report);
      }
      if (data.step) {
        setCurrentStep(data.step as "recording" | "transcribing" | "generating" | "completed");
        console.log('Updated step:', data.step);
      }
    });
  }, [onUpdate]);

  const { data: templates = [] } = useQuery<PromptTemplate[]>({
    queryKey: ["/api/prompt-templates/active"],
    refetchOnWindowFocus: true,
    refetchInterval: 2000 // Auto-refresh every 2 seconds to sync with template changes
  });

  // Debug log to check the current state
  console.log("Selected template:", selectedTemplate);
  console.log("Templates loaded:", templates?.length || 0);

  const createMutation = useMutation({
    mutationFn: async (data: InsertPromptTemplate) => {
      const response = await apiRequest("POST", "/api/prompt-templates", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/prompt-templates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/prompt-templates/active"] });
      setIsWizardOpen(false);
      toast({
        title: "Template Created",
        description: "Prompt template has been created successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Creation Failed",
        description: "Failed to create prompt template.",
        variant: "destructive",
      });
    },
  });

  const handleWizardComplete = (data: InsertPromptTemplate) => {
    createMutation.mutate(data);
  };

  const handleEmergencyStop = () => {
    setCurrentStep("recording");
    setTranscription("");
    setReportContent(null);
  };

  const handleTranscriptionComplete = (text: string) => {
    setTranscription(text);
    setCurrentStep("generating");
  };

  const handleReportGenerated = (report: any) => {
    setReportContent(report);
    setCurrentStep("completed");
  };

  const handleReportImproved = (improvedReport: string) => {
    setReportContent(improvedReport);
  };

  const handleClearContent = () => {
    setTranscription("");
    setReportContent(null);
    setCurrentStep("recording");
    // This will also clear the text input and AI feedback sections
  };

  // Get the current URL for QR code generation with session ID
  const mobileUrl = `${window.location.origin}/mobile?session=${sessionId}`;

  return (
    <div className="min-h-screen bg-medical-surface">
      
      <div className="flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-gradient-to-r from-slate-800 to-slate-900 text-white px-6 py-8 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-8 py-6 border border-white/30 shadow-xl flex-1 mr-6">
              <h1 className="text-5xl font-bold text-white mb-3 drop-shadow-sm">MedScribe</h1>
              <p className="text-gray-100 text-xl font-medium mb-4">AI-Powered Medical Dictation System</p>
              <div className="text-gray-200 text-base font-medium">OpenAI Whisper + GPT-4o</div>
            </div>
            
            <div className="flex flex-col items-center space-y-2">
              <QRCodeGenerator url={mobileUrl} size={150} />
              <p className="text-gray-200 text-sm font-medium text-center">Use your phone to record audio</p>
            </div>
          </div>
        </header>

        {/* Workflow Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">

            {/* Control Panel Row */}
            <div className="mb-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Report Template */}
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">Report Template</h3>
                      <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
                        <DialogTrigger asChild>
                          <Button className="bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-lg ml-2" size="sm">
                            <Wand2 className="mr-2 h-4 w-4" />
                            Prompt Wizard
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>AI Prompt Wizard</DialogTitle>
                          </DialogHeader>
                          <PromptWizard onComplete={handleWizardComplete} onClose={() => setIsWizardOpen(false)} />
                        </DialogContent>
                      </Dialog>
                    </div>
                    <Select 
                      value={selectedTemplate} 
                      onValueChange={(value) => setSelectedTemplate(value)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="選擇報告模板" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ai-selection">🤖 AI Selection (自動選擇)</SelectItem>
                        {[...templates].sort((a, b) => a.name.localeCompare(b.name)).map((template) => (
                          <SelectItem key={template.id} value={template.id.toString()}>
                            {template.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>

                {/* AI Model Selection */}
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">AI Model</h3>
                      <p className="text-sm text-gray-600 mt-1">選擇用於生成報告的OpenAI模型</p>
                    </div>
                    <Select 
                      value={selectedModel} 
                      onValueChange={setSelectedModel}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gpt-4o">GPT-4o (推薦)</SelectItem>
                        <SelectItem value="gpt-4o-mini">GPT-4o Mini (快速)</SelectItem>
                        <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                        <SelectItem value="gpt-4">GPT-4</SelectItem>
                        <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo (經濟)</SelectItem>
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Input Methods Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Audio Recording */}
              <RecordingInterface 
                currentStep={currentStep}
                onStepChange={setCurrentStep}
                onTranscriptionComplete={handleTranscriptionComplete}
                patientInfo={{}}
                selectedTemplate={selectedTemplate}
                selectedModel={selectedModel}
                transcription={transcription}
                onReportGenerated={handleReportGenerated}
                onClearContent={handleClearContent}
              />

              {/* Text Input */}
              <TextInputSection 
                selectedTemplate={selectedTemplate}
                selectedModel={selectedModel}
                onReportGenerated={handleReportGenerated}
                onClearContent={handleClearContent}
              />
            </div>

            {/* Transcription, Report & AI Feedback - Vertical Layout */}
            <div className="mt-8 space-y-6">
              {/* Transcription Section */}
              <TranscriptionPanel 
                transcription={transcription}
                currentStep={currentStep}
                onTranscriptionChange={setTranscription}
                selectedTemplate={selectedTemplate}
                selectedModel={selectedModel}
                onReportGenerated={handleReportGenerated}
                onClearContent={handleClearContent}
              />
              
              {/* Generated Report Section */}
              <ReportPanel 
                reportContent={reportContent}
                currentStep={currentStep}
                selectedTemplate={selectedTemplate}
                selectedModel={selectedModel}
                transcription={transcription}
              />
              
              {/* AI Feedback Section */}
              <AIFeedbackSection
                reportContent={reportContent}
                selectedTemplate={selectedTemplate}
                selectedModel={selectedModel}
                onReportImproved={handleReportImproved}
              />
            </div>

            {/* Prompt Management */}
            <div id="prompt-management">
              <PromptManagement />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// PromptWizard Component
interface PromptWizardProps {
  onComplete: (data: InsertPromptTemplate) => void;
  onClose: () => void;
}

function PromptWizard({ onComplete, onClose }: PromptWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [wizardData, setWizardData] = useState({
    modality: "",
    bodyPart: "",
    clinicalHistory: "",
    findingsDetail: "",
    impressionStyle: "",
    structureFormat: "",
    templateType: ""
  });
  const { toast } = useToast();

  const generatePromptMutation = useMutation({
    mutationFn: async (data: typeof wizardData) => {
      const response = await apiRequest("POST", "/api/generate-wizard-prompt", data);
      return response.json();
    },
    onSuccess: (result) => {
      onComplete({
        name: result.name,
        content: result.content
      });
      onClose();
      toast({
        title: "Prompt Created",
        description: "AI-generated prompt template has been created successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Generation Failed",
        description: "Failed to generate prompt template. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleNext = () => {
    if (currentStep < 6) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsGenerating(true);
      generatePromptMutation.mutate(wizardData);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const updateWizardData = (key: string, value: string) => {
    setWizardData({ ...wizardData, [key]: value });
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <Label>What imaging modality?</Label>
            <Select value={wizardData.modality} onValueChange={(value) => updateWizardData("modality", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select imaging modality" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CT">CT Scan</SelectItem>
                <SelectItem value="MRI">MRI</SelectItem>
                <SelectItem value="X-ray">X-ray</SelectItem>
                <SelectItem value="Ultrasound">Ultrasound</SelectItem>
                <SelectItem value="Nuclear Medicine">Nuclear Medicine</SelectItem>
                <SelectItem value="Mammography">Mammography</SelectItem>
                <SelectItem value="Fluoroscopy">Fluoroscopy</SelectItem>
                <SelectItem value="PET/CT">PET/CT</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      
      case 2:
        return (
          <div className="space-y-4">
            <Label>What body part?</Label>
            <Select value={wizardData.bodyPart} onValueChange={(value) => updateWizardData("bodyPart", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select body part" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Head/Brain">Head/Brain</SelectItem>
                <SelectItem value="Neck">Neck</SelectItem>
                <SelectItem value="Chest">Chest</SelectItem>
                <SelectItem value="Abdomen">Abdomen</SelectItem>
                <SelectItem value="Pelvis">Pelvis</SelectItem>
                <SelectItem value="Spine">Spine</SelectItem>
                <SelectItem value="Extremities">Extremities</SelectItem>
                <SelectItem value="Musculoskeletal">Musculoskeletal</SelectItem>
                <SelectItem value="Cardiovascular">Cardiovascular</SelectItem>
                <SelectItem value="Whole Body">Whole Body</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      
      case 3:
        return (
          <div className="space-y-4">
            <Label>Include clinical history in report?</Label>
            <Select value={wizardData.clinicalHistory} onValueChange={(value) => updateWizardData("clinicalHistory", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select clinical history inclusion" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Yes">Yes - Include clinical history</SelectItem>
                <SelectItem value="No">No - Skip clinical history</SelectItem>
                <SelectItem value="Brief">Brief - Summary only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      
      case 4:
        return (
          <div className="space-y-4">
            <Label>Findings Detail Level</Label>
            <Select value={wizardData.findingsDetail} onValueChange={(value) => updateWizardData("findingsDetail", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select findings detail level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Brief">Brief - Focus only on significant abnormalities or clinically relevant findings</SelectItem>
                <SelectItem value="Moderate">Moderate - Include some normal structures and abnormalities</SelectItem>
                <SelectItem value="Comprehensive">Comprehensive - Systematically describe all visible anatomical structures</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      
      case 5:
        return (
          <div className="space-y-4">
            <Label>Impression Style</Label>
            <Select value={wizardData.impressionStyle} onValueChange={(value) => updateWizardData("impressionStyle", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select impression style" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Diagnosis Only">Diagnosis Only - List diagnoses without supporting rationale</SelectItem>
                <SelectItem value="Diagnosis with Rationale">Diagnosis with Rationale - Include diagnosis and supporting evidence</SelectItem>
                <SelectItem value="Include Recommendations">Include Recommendations - Add follow-up or additional imaging suggestions</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      
      case 6:
        return (
          <div className="space-y-4">
            <Label>Structure Format</Label>
            <Select value={wizardData.structureFormat} onValueChange={(value) => updateWizardData("structureFormat", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select structure format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="prose">Prose - Narrative paragraph format</SelectItem>
                <SelectItem value="bulleted">Bulleted List - Structured findings and impression</SelectItem>
                <SelectItem value="ACR">Template Format - ACR standard template</SelectItem>
                <SelectItem value="institutional">Template Format - Institutional template</SelectItem>
                <SelectItem value="custom">Template Format - Custom template</SelectItem>
              </SelectContent>
            </Select>
            {wizardData.structureFormat === "custom" && (
              <div className="mt-4">
                <Label>Custom Template Type</Label>
                <Input
                  value={wizardData.templateType}
                  onChange={(e) => updateWizardData("templateType", e.target.value)}
                  placeholder="Describe your custom template format"
                />
              </div>
            )}
          </div>
        );
      
      default:
        return null;
    }
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 1: return wizardData.modality !== "";
      case 2: return wizardData.bodyPart !== "";
      case 3: return wizardData.clinicalHistory !== "";
      case 4: return wizardData.findingsDetail !== "";
      case 5: return wizardData.impressionStyle !== "";
      case 6: return wizardData.structureFormat !== "" && (wizardData.structureFormat !== "custom" || wizardData.templateType !== "");
      default: return false;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-500">
          Step {currentStep} of 6
        </div>
        <div className="w-full max-w-xs bg-gray-200 rounded-full h-2 ml-4">
          <div 
            className="bg-purple-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(currentStep / 6) * 100}%` }}
          ></div>
        </div>
      </div>
      
      <div className="min-h-[120px]">
        {renderStep()}
      </div>
      
      <div className="flex justify-between">
        <Button 
          variant="outline" 
          onClick={handleBack}
          disabled={currentStep === 1}
        >
          Back
        </Button>
        <Button 
          onClick={handleNext}
          disabled={!isStepValid() || generatePromptMutation.isPending}
          className="bg-purple-600 hover:bg-purple-700"
        >
          {generatePromptMutation.isPending ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Generating...
            </>
          ) : currentStep === 6 ? (
            "Generate Template"
          ) : (
            "Next"
          )}
        </Button>
      </div>
    </div>
  );
}
