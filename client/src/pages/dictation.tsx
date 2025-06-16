import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import WorkflowSteps from "@/components/workflow-steps";
import RecordingInterface from "@/components/recording-interface";
import TranscriptionPanel from "@/components/transcription-panel";
import ReportPanel from "@/components/report-panel";
import AIFeedbackSection from "@/components/ai-feedback-section";
import PromptManagement from "@/components/prompt-management";
import TextInputSection from "@/components/text-input-section";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StopCircle } from "lucide-react";
import type { PromptTemplate } from "@shared/schema";

export default function DictationPage() {
  const [currentStep, setCurrentStep] = useState<"recording" | "transcribing" | "generating" | "completed">("recording");
  const [selectedTemplate, setSelectedTemplate] = useState<number | undefined>();
  const [selectedModel, setSelectedModel] = useState<string>("gpt-4o");
  const [transcription, setTranscription] = useState("");
  const [reportContent, setReportContent] = useState<any>(null);

  const { data: templates = [] } = useQuery<PromptTemplate[]>({
    queryKey: ["/api/prompt-templates/active"],
    refetchOnWindowFocus: true,
    refetchInterval: 2000 // Auto-refresh every 2 seconds to sync with template changes
  });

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
  };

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

          </div>
        </header>

        {/* Workflow Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            <WorkflowSteps currentStep={currentStep} />

            {/* Top Row: Control Panel, Audio Recording, Text Input */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
              {/* Left Column: Control Panel */}
              <div className="space-y-6">
                {/* Report Template */}
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-gray-900">Report Template</h3>
                      <Button 
                        size="sm" 
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => document.getElementById('prompt-management')?.scrollIntoView({ behavior: 'smooth' })}
                      >
                        New Prompt
                      </Button>
                    </div>
                    <Select 
                      value={selectedTemplate?.toString()} 
                      onValueChange={(value) => setSelectedTemplate(parseInt(value))}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="選擇報告模板" />
                      </SelectTrigger>
                      <SelectContent>
                        {templates.map((template) => (
                          <SelectItem key={template.id} value={template.id.toString()}>
                            {template.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>

                {/* AI Model Selection */}
                <Card>
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <h3 className="text-lg font-bold text-gray-900">AI Model</h3>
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

              {/* Middle Column: Audio Recording */}
              <div className="lg:col-span-2">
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
              </div>

              {/* Right Column: Text Input */}
              <div>
                <TextInputSection 
                  selectedTemplate={selectedTemplate}
                  selectedModel={selectedModel}
                  onReportGenerated={handleReportGenerated}
                  onClearContent={handleClearContent}
                />
              </div>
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
