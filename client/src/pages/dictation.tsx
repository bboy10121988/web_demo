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
import VideoTutorial from "@/components/video-tutorial";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StopCircle, LogOut, Plus, Wand2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { PromptTemplate, InsertPromptTemplate } from "@shared/schema";

// PromptForm component for manual template creation
interface PromptFormProps {
  template?: PromptTemplate;
  onSubmit: (data: any) => void;
}

const PromptForm = ({ template, onSubmit }: PromptFormProps) => {
  const [formData, setFormData] = useState({
    name: template?.name || "",
    content: template?.content || ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">名稱</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="模板名稱"
          required
        />
      </div>
      
      <div>
        <Label htmlFor="content">提示內容</Label>
        <Textarea
          id="content"
          value={formData.content}
          onChange={(e) => setFormData({ ...formData, content: e.target.value })}
          placeholder="輸入提示模板內容..."
          rows={8}
          required
        />
      </div>
      
      <Button type="submit" className="w-full">
        {template ? "更新模板" : "創建模板"}
      </Button>
    </form>
  );
};

// PromptWizard component for AI-assisted template creation
interface PromptWizardProps {
  onComplete: (data: InsertPromptTemplate) => void;
  onClose: () => void;
}

const PromptWizard = ({ onComplete, onClose }: PromptWizardProps) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [wizardData, setWizardData] = useState({
    modality: "",
    bodyPart: "",
    clinicalHistory: "",
    language: "",
    reportStyle: "",
    findingsCount: "",
    findingsDetail: "",
    reportSections: "",
    specialRequirements: ""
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
        title: "模板創建成功",
        description: "AI生成的提示模板已創建成功",
      });
    },
    onError: () => {
      toast({
        title: "生成失敗",
        description: "無法生成提示模板，請重試",
        variant: "destructive",
      });
    },
  });

  const handleNext = () => {
    if (currentStep < 9) {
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
    setWizardData(prev => ({ ...prev, [key]: value }));
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <Label>這次影像的模態是什麼？勾選</Label>
            <Select value={wizardData.modality} onValueChange={(value) => updateWizardData("modality", value)}>
              <SelectTrigger>
                <SelectValue placeholder="選擇影像模態" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="X-ray">X-ray</SelectItem>
                <SelectItem value="CT">CT</SelectItem>
                <SelectItem value="MRI">MRI</SelectItem>
                <SelectItem value="Ultrasound">Ultrasound</SelectItem>
                <SelectItem value="Mammography">Mammography</SelectItem>
                <SelectItem value="其他">其他</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      
      case 2:
        return (
          <div className="space-y-4">
            <Label>影像檢查的部位是哪裡？勾選</Label>
            <Select value={wizardData.bodyPart} onValueChange={(value) => updateWizardData("bodyPart", value)}>
              <SelectTrigger>
                <SelectValue placeholder="選擇檢查部位" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="腦部">腦部</SelectItem>
                <SelectItem value="頭頸部">頭頸部</SelectItem>
                <SelectItem value="胸部">胸部</SelectItem>
                <SelectItem value="乳房">乳房</SelectItem>
                <SelectItem value="腹部與骨盆">腹部與骨盆</SelectItem>
                <SelectItem value="脊椎">脊椎</SelectItem>
                <SelectItem value="四肢">四肢</SelectItem>
                <SelectItem value="心血管">心血管</SelectItem>
                <SelectItem value="全身掃描">全身掃描</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      
      case 3:
        return (
          <div className="space-y-4">
            <Label>這個檢查的參數為何？</Label>
            <p className="text-sm text-gray-600">（請使用者輸入或選無）</p>
            <Textarea 
              value={wizardData.clinicalHistory}
              onChange={(e) => updateWizardData("clinicalHistory", e.target.value)}
              placeholder="請輸入檢查參數，或留空選擇無"
              className="min-h-[100px]"
            />
          </div>
        );
      
      case 4:
        return (
          <div className="space-y-4">
            <Label>您希望報告使用什麼語言？單選</Label>
            <Select value={wizardData.language} onValueChange={(value) => updateWizardData("language", value)}>
              <SelectTrigger>
                <SelectValue placeholder="選擇報告語言" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="中文">中文</SelectItem>
                <SelectItem value="英文">英文</SelectItem>
                <SelectItem value="中英文對照">中英文對照</SelectItem>
                <SelectItem value="其他">其他</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      case 5:
        return (
          <div className="space-y-4">
            <Label>您希望報告的風格或語氣如何？</Label>
            <Select value={wizardData.reportStyle} onValueChange={(value) => updateWizardData("reportStyle", value)}>
              <SelectTrigger>
                <SelectValue placeholder="選擇報告風格" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="述敘式">述敘式</SelectItem>
                <SelectItem value="條列式">條列式</SelectItem>
                <SelectItem value="其他">其他</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      case 6:
        return (
          <div className="space-y-4">
            <Label>條列式的話，要大約幾個findings？(2-10或跳過)</Label>
            <Select value={wizardData.findingsCount} onValueChange={(value) => updateWizardData("findingsCount", value)}>
              <SelectTrigger>
                <SelectValue placeholder="選擇findings數量" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2-3個">2-3個</SelectItem>
                <SelectItem value="4-5個">4-5個</SelectItem>
                <SelectItem value="6-7個">6-7個</SelectItem>
                <SelectItem value="8-10個">8-10個</SelectItem>
                <SelectItem value="跳過">跳過</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      case 7:
        return (
          <div className="space-y-4">
            <Label>您希望findings的內容的詳細程度？單選 (簡明/中等/詳細)</Label>
            <Select value={wizardData.findingsDetail} onValueChange={(value) => updateWizardData("findingsDetail", value)}>
              <SelectTrigger>
                <SelectValue placeholder="選擇詳細程度" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="簡明">簡明</SelectItem>
                <SelectItem value="中等">中等</SelectItem>
                <SelectItem value="詳細">詳細</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      case 8:
        return (
          <div className="space-y-4">
            <Label>您希望報告包含哪些部份？複選題 (影像參數/病史/findings/impression/其他)</Label>
            <div className="space-y-2">
              {["影像參數", "病史", "findings", "impression", "其他"].map((section) => (
                <div key={section} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id={section}
                    checked={wizardData.reportSections.includes(section)}
                    onChange={(e) => {
                      const currentSections = wizardData.reportSections.split(',').filter(Boolean);
                      if (e.target.checked) {
                        updateWizardData("reportSections", [...currentSections, section].join(','));
                      } else {
                        updateWizardData("reportSections", currentSections.filter(s => s !== section).join(','));
                      }
                    }}
                    className="rounded border-gray-300"
                  />
                  <label htmlFor={section} className="text-sm">{section}</label>
                </div>
              ))}
            </div>
          </div>
        );
      case 9:
        return (
          <div className="space-y-4">
            <Label>您還有其他特殊需求嗎？自行輸入</Label>
            <Textarea 
              value={wizardData.specialRequirements}
              onChange={(e) => updateWizardData("specialRequirements", e.target.value)}
              placeholder="請輸入任何特殊需求或要求"
              className="min-h-[100px]"
            />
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
      case 3: return true; // Optional field
      case 4: return wizardData.language !== "";
      case 5: return wizardData.reportStyle !== "";
      case 6: return wizardData.findingsCount !== "";
      case 7: return wizardData.findingsDetail !== "";
      case 8: return wizardData.reportSections !== "";
      case 9: return true; // Optional field
      default: return false;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-500">
          步驟 {currentStep} / 9
        </div>
        <div className="w-full max-w-xs bg-gray-200 rounded-full h-2 ml-4">
          <div 
            className="bg-purple-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(currentStep / 9) * 100}%` }}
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
          上一步
        </Button>
        <Button 
          onClick={handleNext}
          disabled={!isStepValid() || isGenerating}
        >
          {currentStep === 9 ? (isGenerating ? "生成中..." : "生成模板") : "下一步"}
        </Button>
      </div>
    </div>
  );
};

export default function DictationPage() {
  const [currentStep, setCurrentStep] = useState<"recording" | "transcribing" | "generating" | "completed">("recording");
  const [selectedTemplate, setSelectedTemplate] = useState<string>("15");

  const [transcription, setTranscription] = useState("");
  const [reportContent, setReportContent] = useState<any>(null);

  const [sessionId] = useState(() => Math.random().toString(36).substring(7));
  const [showTutorial, setShowTutorial] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const { toast } = useToast();

  // Template creation mutation
  const createMutation = useMutation({
    mutationFn: async (data: InsertPromptTemplate) => {
      const response = await apiRequest("POST", "/api/prompt-templates", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/prompt-templates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/prompt-templates/active"] });
      setIsCreateOpen(false);
      setIsWizardOpen(false);
      toast({
        title: "模板創建成功",
        description: "新的提示模板已創建",
      });
    },
    onError: () => {
      toast({
        title: "創建失敗",
        description: "無法創建模板，請重試",
        variant: "destructive",
      });
    },
  });

  const handleCreate = (data: InsertPromptTemplate) => {
    createMutation.mutate(data);
  };

  const handleWizardComplete = (data: InsertPromptTemplate) => {
    createMutation.mutate(data);
  };

  // WebSocket connection for syncing with mobile
  const { isConnected, onUpdate, sendSync } = useWebSocket(sessionId);

  // Check if user wants to hide tutorial
  useEffect(() => {
    const hideTutorial = localStorage.getItem('hideTutorial');
    if (!hideTutorial) {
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

  // Set default template to template 15 (X-ray) if available, otherwise first template
  useEffect(() => {
    if (templates && templates.length > 0) {
      // Check if template 15 exists
      const template15 = templates.find(t => t.id === 15);
      const targetTemplate = template15 ? "15" : templates[0].id.toString();
      
      // Only update if current selection doesn't exist in templates
      const currentTemplateExists = templates.find(t => t.id.toString() === selectedTemplate);
      if (!currentTemplateExists) {
        setSelectedTemplate(targetTemplate);
        
        // Sync to mobile if connected
        if (sessionId) {
          sendSync({ selectedTemplate: targetTemplate }).catch(console.error);
        }
      }
    }
  }, [templates, selectedTemplate, sessionId, sendSync]);

  // Send initial template to mobile when connection is established
  useEffect(() => {
    if (isConnected && selectedTemplate && sessionId) {
      sendSync({ selectedTemplate }).catch(console.error);
    }
  }, [isConnected, selectedTemplate, sessionId, sendSync]);

  // Debug log to check the current state
  console.log("Selected template:", selectedTemplate);
  console.log("Templates loaded:", templates?.length || 0);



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
              <h1 className="text-5xl font-bold text-white mb-3 drop-shadow-sm">UltraNeuron 從語音到報告，只需幾秒</h1>
              <p className="text-gray-100 text-xl font-medium mb-4">AI-Powered Medical Dictation System</p>
              <div className="text-gray-200 text-base font-medium">OpenAI Whisper + GPT-4o</div>
            </div>
            
            <div className="flex flex-col items-center space-y-2" data-tutorial="qr-code">
              <QRCodeGenerator url={mobileUrl} size={150} />
              <div className="text-gray-200 text-sm font-medium text-center">
                <p>掃瞄QR code</p>
                <p>用你的手機直接進行語音輸入</p>
              </div>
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
              <Card className="hover:shadow-lg transition-all duration-300 border-4 border-blue-500 bg-gradient-to-r from-blue-50 to-indigo-50 shadow-lg" data-tutorial="template-section">
                <CardContent className="p-8">
                  <div className="mb-6 flex items-center justify-between">
                    <h3 className="text-2xl font-black text-blue-800 tracking-tight bg-blue-100 px-4 py-2 rounded-lg shadow-sm">步驟1 選擇或建立報告模板</h3>
                    <div className="flex gap-3">
                      <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
                        <DialogTrigger asChild>
                          <Button 
                            variant="default" 
                            size="default"
                            className="bg-purple-600 hover:bg-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
                          >
                            <Wand2 className="mr-2 h-4 w-4" />
                            模板建立精靈
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                          <PromptWizard 
                            onComplete={handleWizardComplete} 
                            onClose={() => setIsWizardOpen(false)} 
                          />
                        </DialogContent>
                      </Dialog>
                      
                      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                        <DialogTrigger asChild>
                          <Button 
                            variant="default" 
                            size="default"
                            className="bg-green-600 hover:bg-green-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
                          >
                            <Plus className="mr-2 h-4 w-4" />
                            手動新增模板
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>手動新增模板</DialogTitle>
                          </DialogHeader>
                          <PromptForm onSubmit={handleCreate} />
                        </DialogContent>
                      </Dialog>
                    </div>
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
                    <SelectTrigger className="w-full h-16 text-xl font-bold border-3 border-blue-400 bg-white shadow-md hover:shadow-lg transition-all duration-300 focus:ring-4 focus:ring-blue-300">
                      <SelectValue placeholder="選擇報告模板" className="text-xl font-bold text-blue-800" />
                    </SelectTrigger>
                    <SelectContent className="border-2 border-blue-300 shadow-xl">

                      {[...templates].sort((a, b) => a.name.localeCompare(b.name)).map((template) => (
                        <SelectItem key={template.id} value={template.id.toString()} className="text-lg font-semibold py-3 hover:bg-blue-50">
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
              <div data-tutorial="text-input-section">
                <TextInputSection 
                  selectedTemplate={selectedTemplate}
                  selectedModel="gpt-4o"
                  onReportGenerated={handleReportGenerated}
                  onClearContent={handleClearContent}
                />
              </div>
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
      <VideoTutorial
        isVisible={showTutorial}
        onComplete={handleTutorialComplete}
        onSkip={handleTutorialSkip}
      />
    </div>
  );
}


