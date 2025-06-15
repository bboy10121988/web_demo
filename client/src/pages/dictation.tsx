import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import WorkflowSteps from "@/components/workflow-steps";
import RecordingInterface from "@/components/recording-interface";
import TranscriptionPanel from "@/components/transcription-panel";
import ReportPanel from "@/components/report-panel";
import PromptManagement from "@/components/prompt-management";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StopCircle } from "lucide-react";
import type { PromptTemplate } from "@shared/schema";

export default function DictationPage() {
  const [currentStep, setCurrentStep] = useState<"recording" | "transcribing" | "generating" | "completed">("recording");
  const [selectedTemplate, setSelectedTemplate] = useState<number | undefined>();
  const [transcription, setTranscription] = useState("");
  const [reportContent, setReportContent] = useState<any>(null);

  const { data: templates = [] } = useQuery<PromptTemplate[]>({
    queryKey: ["/api/prompt-templates/active"]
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

  return (
    <div className="min-h-screen bg-medical-surface">
      
      <div className="flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-gradient-to-r from-slate-800 to-slate-900 text-white px-6 py-8 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-8 py-6 border border-white/30 shadow-xl">
              <h1 className="text-4xl font-bold text-white mb-2 drop-shadow-sm">MedScribe</h1>
              <p className="text-gray-100 text-lg font-medium">AI-Powered Medical Dictation System</p>
              <div className="flex items-center mt-3 space-x-4">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  <span className="text-gray-100 text-sm font-medium">System Online</span>
                </div>
                <div className="text-gray-200 text-sm font-medium">OpenAI Whisper + GPT-4o</div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                onClick={handleEmergencyStop} 
                className="bg-red-600 hover:bg-red-700 text-white border-red-500 shadow-lg font-medium"
                variant="outline"
              >
                <StopCircle className="mr-2 h-4 w-4" />
                Emergency Stop
              </Button>
            </div>
          </div>
        </header>

        {/* Workflow Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            <WorkflowSteps currentStep={currentStep} />

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Recording Interface */}
              <div className="lg:col-span-3">
                <RecordingInterface 
                  currentStep={currentStep}
                  onStepChange={setCurrentStep}
                  onTranscriptionComplete={handleTranscriptionComplete}
                  patientInfo={{}}
                  selectedTemplate={selectedTemplate}
                  transcription={transcription}
                  onReportGenerated={handleReportGenerated}
                />
              </div>

              {/* Control Panel */}
              <div className="space-y-6">
                {/* Report Template */}
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-gray-900">Report Template</h3>
                      <Button 
                        size="sm" 
                        className="bg-medical-blue hover:bg-medical-blue-dark"
                        onClick={() => document.getElementById('prompt-management')?.scrollIntoView({ behavior: 'smooth' })}
                      >
                        Manage Templates
                      </Button>
                    </div>
                    <div className="space-y-3">
                      {templates.map((template) => (
                        <label key={template.id} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                          <input
                            type="radio"
                            name="template"
                            className="text-medical-blue focus:ring-medical-blue"
                            checked={selectedTemplate === template.id}
                            onChange={() => setSelectedTemplate(template.id)}
                          />
                          <span className="font-medium">{template.name}</span>
                        </label>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Transcription & Report Generation */}
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TranscriptionPanel 
                transcription={transcription}
                currentStep={currentStep}
                onTranscriptionChange={setTranscription}
              />
              <ReportPanel 
                reportContent={reportContent}
                currentStep={currentStep}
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
