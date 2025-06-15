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

            <div className="max-w-4xl">
              {/* Recording Interface */}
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
