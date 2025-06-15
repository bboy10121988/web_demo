import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import WorkflowSteps from "@/components/workflow-steps";
import RecordingInterface from "@/components/recording-interface";
import TranscriptionPanel from "@/components/transcription-panel";
import ReportPanel from "@/components/report-panel";
import PromptManagement from "@/components/prompt-management";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Shield, Stethoscope, StopCircle } from "lucide-react";
import type { PromptTemplate } from "@shared/schema";

export default function DictationPage() {
  const [currentStep, setCurrentStep] = useState<"recording" | "transcribing" | "generating" | "completed">("recording");
  const [patientId, setPatientId] = useState("");
  const [studyType, setStudyType] = useState("ct-scan");
  const [priority, setPriority] = useState("routine");
  const [selectedTemplate, setSelectedTemplate] = useState<number | undefined>();
  const [transcription, setTranscription] = useState("");
  const [reportContent, setReportContent] = useState<any>(null);
  const [autoDelete, setAutoDelete] = useState(true);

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
    <div className="min-h-screen flex bg-medical-surface">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Medical Dictation Workflow</h2>
              <p className="text-sm text-gray-500 mt-1">Record, transcribe, and generate medical reports securely</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-medical-green rounded-full"></div>
                <span className="text-sm font-medium text-gray-700">System Ready</span>
              </div>
              <Button onClick={handleEmergencyStop} className="bg-medical-red hover:bg-red-600">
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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recording Interface */}
              <div className="lg:col-span-2">
                <RecordingInterface 
                  currentStep={currentStep}
                  onStepChange={setCurrentStep}
                  onTranscriptionComplete={handleTranscriptionComplete}
                  patientInfo={{ patientId, studyType, priority }}
                  selectedTemplate={selectedTemplate}
                  transcription={transcription}
                  onReportGenerated={handleReportGenerated}
                />
              </div>

              {/* Control Panel */}
              <div className="space-y-6">
                {/* Patient Information */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Patient Information</h3>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="patientId">Patient ID</Label>
                        <Input
                          id="patientId"
                          placeholder="Enter patient ID"
                          value={patientId}
                          onChange={(e) => setPatientId(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="studyType">Study Type</Label>
                        <Select value={studyType} onValueChange={setStudyType}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ct-scan">CT Scan</SelectItem>
                            <SelectItem value="mri">MRI</SelectItem>
                            <SelectItem value="x-ray">X-Ray</SelectItem>
                            <SelectItem value="ultrasound">Ultrasound</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="priority">Priority</Label>
                        <Select value={priority} onValueChange={setPriority}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="routine">Routine</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                            <SelectItem value="stat">STAT</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Report Template */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Report Template</h3>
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

                {/* Privacy Controls */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Privacy & Security</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700">HIPAA Compliance</span>
                        <div className="w-2 h-2 bg-medical-green rounded-full"></div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700">End-to-End Encryption</span>
                        <div className="w-2 h-2 bg-medical-green rounded-full"></div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700">Auto-Delete (7 days)</span>
                        <Switch checked={autoDelete} onCheckedChange={setAutoDelete} />
                      </div>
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
            <PromptManagement />
          </div>
        </div>
      </div>
    </div>
  );
}
