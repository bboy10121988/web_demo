import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/useWebSocket";

import RecordingInterface from "@/components/recording-interface";
import TranscriptionPanel from "@/components/transcription-panel";
import ReportPanel from "@/components/report-panel";
import AIFeedbackSection from "@/components/ai-feedback-section-new";
import PromptManagement from "@/components/prompt-management";
import AbbreviationManagement from "@/components/abbreviation-management";
import TextInputSection from "@/components/text-input-section";
import QRCodeGenerator from "@/components/qr-code";
import TutorialOverlay from "@/components/tutorial-overlay";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StopCircle, Wand2, LogOut } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { PromptTemplate, InsertPromptTemplate } from "@shared/schema";

export default function DictationPage() {
  const [currentStep, setCurrentStep] = useState<"recording" | "transcribing" | "generating" | "completed">("recording");
  const [selectedTemplate, setSelectedTemplate] = useState<string | undefined>("ai-selection");

  const [transcription, setTranscription] = useState("");
  const [reportContent, setReportContent] = useState<any>(null);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [sessionId] = useState(() => Math.random().toString(36).substring(7));
  const [showTutorial, setShowTutorial] = useState(false);
  const { toast } = useToast();

  // WebSocket connection for syncing with mobile
  const { isConnected, onUpdate, sendSync } = useWebSocket(sessionId);

  // Check if user has seen tutorial
  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem('ultraneuron-tutorial-seen');
    if (!hasSeenTutorial) {
      setShowTutorial(true);
    }
  }, []);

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

  // Send initial template selection to mobile when connected
  useEffect(() => {
    if (isConnected && selectedTemplate && sessionId) {
      const syncInitialTemplate = async () => {
        try {
          await sendSync({ selectedTemplate });
          console.log('Sent initial template to mobile:', selectedTemplate);
        } catch (error) {
          console.error('Failed to send initial template to mobile:', error);
        }
      };
      syncInitialTemplate();
    }
  }, [isConnected, selectedTemplate, sessionId, sendSync]);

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

  const handleTutorialComplete = () => {
    localStorage.setItem('ultraneuron-tutorial-seen', 'true');
    setShowTutorial(false);
  };

  const handleTutorialSkip = () => {
    localStorage.setItem('ultraneuron-tutorial-seen', 'true');
    setShowTutorial(false);
  };

  const handleClearContent = () => {
    setTranscription("");
    setReportContent(null);
    setCurrentStep("recording");
    // This will also clear the text input and AI feedback sections
  };

  const handleLogout = () => {
    // Clear React Query cache to force re-authentication check
    queryClient.clear();
    // Navigate to logout endpoint
    window.location.href = "/api/logout";
  };

  // Get the current URL for QR code generation with session ID
  const mobileUrl = `${window.location.protocol}//${window.location.host}/mobile?session=${sessionId}`;
  
  // Debug QR code URL generation
  console.log('QR Code URL:', mobileUrl);
  console.log('Session ID:', sessionId);
  console.log('Current origin:', window.location.origin);

  return (
    <div className="min-h-screen bg-medical-surface">
      
      <div className="flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-gradient-to-r from-slate-800 to-slate-900 text-white px-6 py-8 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-8 py-6 border border-white/30 shadow-xl flex-1 mr-6">
              <h1 className="text-5xl font-bold text-white mb-3 drop-shadow-sm">UltraNeuron</h1>
              <p className="text-gray-100 text-xl font-medium mb-4">AI-Powered Medical Dictation System</p>
              <div className="text-gray-200 text-base font-medium">OpenAI Whisper + GPT-4o</div>
            </div>
            
            <div className="flex flex-col items-center space-y-2" data-tutorial="qr-code">
              <QRCodeGenerator url={mobileUrl} size={150} />
              <p className="text-gray-200 text-sm font-medium text-center">用你的手機直接進行語音輸入 光速完成報告</p>
            </div>
            
            <div className="ml-4">
              <Button
                onClick={handleLogout}
                variant="outline"
                size="sm"
                className="bg-white/10 border-white/30 text-white hover:bg-white/20 hover:border-white/50"
              >
                <LogOut className="mr-2 h-4 w-4" />
                登出
              </Button>
            </div>
          </div>
        </header>

        {/* Workflow Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">

            {/* Control Panel Row */}
            <div className="mb-6">
              {/* Report Template */}
              <Card className="hover:shadow-md transition-shadow border-2 border-gray-300" data-tutorial="template-section">
                <CardContent className="p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">步驟1 選擇或建立報告模板</h3>
                    <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
                      <DialogTrigger asChild>
                        <Button className="bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-lg ml-2" size="sm">
                          <Wand2 className="mr-2 h-4 w-4" />
                          模板建立小幫手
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
                    onValueChange={async (value) => {
                      setSelectedTemplate(value);
                      // Sync template selection to mobile device
                      if (sessionId) {
                        try {
                          await sendSync({ selectedTemplate: value });
                          console.log('Synced template selection to mobile:', value);
                        } catch (error) {
                          console.error('Failed to sync template to mobile:', error);
                        }
                      }
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="選擇報告模板" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ai-selection">🤖 自動選擇</SelectItem>
                      {[...templates].sort((a, b) => a.name.localeCompare(b.name)).map((template) => (
                        <SelectItem key={template.id} value={template.id.toString()}>
                          {template.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </CardContent>
              </Card>
            </div>

            {/* Input Methods Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Audio Recording */}
              <div data-tutorial="audio-section">
                <RecordingInterface 
                currentStep={currentStep}
                onStepChange={setCurrentStep}
                onTranscriptionComplete={handleTranscriptionComplete}
                patientInfo={{}}
                selectedTemplate={selectedTemplate}
                selectedModel="gpt-4o"
                transcription={transcription}
                onReportGenerated={handleReportGenerated}
                onClearContent={handleClearContent}
                />
              </div>

              {/* Text Input */}
              <TextInputSection 
                selectedTemplate={selectedTemplate}
                selectedModel="gpt-4o"
                onReportGenerated={handleReportGenerated}
                onClearContent={handleClearContent}
              />
            </div>

            {/* Transcription, Report & AI Feedback - Vertical Layout */}
            <div className="mt-8 space-y-6">
              {/* Transcription Section */}
              <div data-tutorial="transcription-section">
                <TranscriptionPanel 
                transcription={transcription}
                currentStep={currentStep}
                onTranscriptionChange={setTranscription}
                selectedTemplate={selectedTemplate}
                selectedModel="gpt-4o"
                onReportGenerated={handleReportGenerated}
                onClearContent={handleClearContent}
                />
              </div>
              
              {/* Generated Report Section */}
              <div data-tutorial="report-section">
                <ReportPanel 
                reportContent={reportContent}
                currentStep={currentStep}
                selectedTemplate={selectedTemplate}
                selectedModel="gpt-4o"
                transcription={transcription}
                />
              </div>
              
              {/* AI Feedback Section */}
              <AIFeedbackSection
                reportContent={reportContent}
                selectedTemplate={selectedTemplate}
                selectedModel="gpt-4o"
                onReportImproved={handleReportImproved}
              />
            </div>

            {/* Management Sections */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8" data-tutorial="management-section">
              {/* Prompt Management */}
              <div id="prompt-management">
                <PromptManagement />
              </div>
              
              {/* Abbreviation Management */}
              <div id="abbreviation-management">
                <AbbreviationManagement />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tutorial Overlay */}
      <TutorialOverlay
        isVisible={showTutorial}
        onComplete={handleTutorialComplete}
        onSkip={handleTutorialSkip}
      />
    </div>
  );
}


