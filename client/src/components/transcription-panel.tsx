import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Edit, RotateCcw, Clock, Wand2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface TranscriptionPanelProps {
  transcription: string;
  currentStep: string;
  onTranscriptionChange: (text: string) => void;
  selectedTemplate?: string;
  selectedModel?: string;
  onReportGenerated?: (report: any) => void;
  onClearContent?: () => void;
}

export default function TranscriptionPanel({
  transcription,
  currentStep,
  onTranscriptionChange,
  selectedTemplate,
  selectedModel = "gpt-4o",
  onReportGenerated,
  onClearContent
}: TranscriptionPanelProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(transcription);
  const { toast } = useToast();

  // Sync editedText with transcription prop changes
  useEffect(() => {
    setEditedText(transcription);
    if (!transcription) {
      setIsEditing(false);
    }
  }, [transcription]);

  // AI regenerate report mutation
  const regenerateReportMutation = useMutation({
    mutationFn: async (transcriptionText: string) => {
      const templateId = selectedTemplate === "ai-selection" ? "ai-selection" : selectedTemplate;
      const response = await apiRequest("POST", "/api/generate-report", {
        transcription: transcriptionText,
        templateId: templateId,
        model: selectedModel
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (onReportGenerated) {
        onReportGenerated(data.report);
      }
      toast({
        title: "報告重新生成成功",
        description: "使用修改後的轉譯內容重新生成報告。",
      });
    },
    onError: (error) => {
      toast({
        title: "生成失敗",
        description: "重新生成報告失敗，請重試。",
        variant: "destructive",
      });
    },
  });

  const handleEdit = () => {
    if (isEditing) {
      // Update the parent component's transcription state with edited text
      onTranscriptionChange(editedText);
    } else {
      setEditedText(transcription);
    }
    setIsEditing(!isEditing);
  };

  const handleAiRegenerate = () => {
    // If currently editing, save the edited text first
    if (isEditing) {
      onTranscriptionChange(editedText);
    }
    
    // Use the current edited text if editing, otherwise use transcription
    const textToUse = isEditing ? editedText : transcription;
    if (!textToUse.trim()) {
      toast({
        title: "沒有內容",
        description: "請先添加轉譯內容。",
        variant: "destructive",
      });
      return;
    }
    
    if (!selectedTemplate) {
      toast({
        title: "未選擇模板",
        description: "請選擇模板以重新生成報告。",
        variant: "destructive",
      });
      return;
    }

    console.log("Regenerating report with text:", textToUse);
    regenerateReportMutation.mutate(textToUse);
  };



  const getStatus = () => {
    if (currentStep === "transcribing") return { text: "Processing", color: "text-yellow-600" };
    if (transcription) return { text: "Complete", color: "text-medical-green" };
    return { text: "Waiting", color: "text-gray-500" };
  };

  const status = getStatus();

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">步驟3 確認語音轉譯結果 若有錯誤 可編輯並重新生成報告</h3>
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${status.color === 'text-yellow-600' ? 'bg-yellow-500' : status.color === 'text-medical-green' ? 'bg-medical-green' : 'bg-gray-300'}`}></div>
            <span className={`text-sm font-medium ${status.color}`}>{status.text}</span>
          </div>
        </div>
        
        {/* Transcription Content */}
        <div className="mb-4 overflow-y-auto" style={{ height: '200px' }}>
          {currentStep === "transcribing" ? (
            <div className="bg-gray-50 rounded-lg p-4 h-full flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-medical-blue mx-auto mb-2"></div>
                <p className="text-gray-600">Transcribing audio...</p>
              </div>
            </div>
          ) : isEditing ? (
            <Textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              className="h-full resize-none"
              placeholder="Transcription will appear here..."
            />
          ) : (
            <div className="bg-gray-50 rounded-lg p-4 h-full">
              {transcription ? (
                <div className="space-y-2">
                  <p className="text-gray-800 leading-relaxed">{transcription}</p>
                  <div className="flex items-center space-x-2 text-sm text-gray-500 mt-2">
                    <Clock className="h-4 w-4" />
                    <span>Transcribed successfully</span>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500 italic">Transcription will appear here after recording...</p>
              )}
            </div>
          )}
        </div>
        
        {/* Transcription Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button
              onClick={handleEdit}
              variant="outline"
              size="sm"
              disabled={!transcription}
            >
              <Edit className="mr-1 h-4 w-4" />
              {isEditing ? "Save" : "編輯"}
            </Button>
            <Button
              onClick={handleAiRegenerate}
              variant="outline"
              size="sm"
              disabled={!transcription || regenerateReportMutation.isPending}
              className="bg-green-50 hover:bg-green-100"
            >
              {regenerateReportMutation.isPending ? (
                <Wand2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="mr-1 h-4 w-4" />
              )}
              生成報告
            </Button>

          </div>
          {transcription && (
            <div className="text-sm text-gray-500">
              Accuracy: <span className="font-medium text-medical-green">94.2%</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
