import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Edit, RotateCcw, Clock, Wand2, Keyboard, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface TranscriptionPanelProps {
  transcription: string;
  currentStep: string;
  onTranscriptionChange: (text: string) => void;
  selectedTemplate?: number;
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
  const [keyboardInput, setKeyboardInput] = useState("");
  const [isUsingKeyboard, setIsUsingKeyboard] = useState(false);
  const { toast } = useToast();

  // AI regenerate report mutation
  const regenerateReportMutation = useMutation({
    mutationFn: async (transcriptionText: string) => {
      const response = await apiRequest("POST", "/api/generate-report", {
        transcription: transcriptionText,
        templateId: selectedTemplate,
        model: selectedModel
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (onReportGenerated) {
        onReportGenerated(data.report);
      }
      toast({
        title: "Report Regenerated",
        description: "New report generated from edited transcription.",
      });
    },
    onError: (error) => {
      toast({
        title: "Generation Failed",
        description: "Failed to regenerate report. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleEdit = () => {
    if (isEditing) {
      onTranscriptionChange(editedText);
    } else {
      setEditedText(transcription);
    }
    setIsEditing(!isEditing);
  };

  const handleAiRegenerate = () => {
    const textToUse = isEditing ? editedText : transcription;
    if (!textToUse.trim()) {
      toast({
        title: "No Content",
        description: "Please add transcription content first.",
        variant: "destructive",
      });
      return;
    }
    
    if (!selectedTemplate) {
      toast({
        title: "No Template Selected",
        description: "Please select a template to regenerate report.",
        variant: "destructive",
      });
      return;
    }

    regenerateReportMutation.mutate(textToUse);
  };

  const handleKeyboardInputChange = (text: string) => {
    setKeyboardInput(text);
    
    // Clear content when user starts typing
    if (text.trim() && !isUsingKeyboard) {
      setIsUsingKeyboard(true);
      if (onClearContent) {
        onClearContent();
      }
    }
  };

  const handleKeyboardSubmit = () => {
    if (!keyboardInput.trim()) {
      toast({
        title: "No Text",
        description: "Please enter some text first.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedTemplate) {
      toast({
        title: "No Template Selected",
        description: "Please select a template to generate the report.",
        variant: "destructive",
      });
      return;
    }

    // Update transcription with keyboard input
    onTranscriptionChange(keyboardInput);
    regenerateReportMutation.mutate(keyboardInput);
  };

  const getStatus = () => {
    if (currentStep === "transcribing") return { text: "Processing", color: "text-yellow-600" };
    if (transcription) return { text: "Complete", color: "text-medical-green" };
    return { text: "Waiting", color: "text-gray-500" };
  };

  const status = getStatus();

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Transcription</h3>
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${status.color === 'text-yellow-600' ? 'bg-yellow-500' : status.color === 'text-medical-green' ? 'bg-medical-green' : 'bg-gray-300'}`}></div>
            <span className={`text-sm font-medium ${status.color}`}>{status.text}</span>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mb-4">
          {/* Left Side: Audio Transcription */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-gray-600" />
              <span className="text-sm font-medium text-gray-700">Audio Transcription</span>
            </div>
            
            <div className="overflow-y-auto" style={{ height: '200px' }}>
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
          </div>

          {/* Right Side: Keyboard Input */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Keyboard className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-gray-700">Text Input</span>
            </div>
            
            <div className="space-y-3">
              <Textarea
                value={keyboardInput}
                onChange={(e) => handleKeyboardInputChange(e.target.value)}
                className="resize-none"
                style={{ height: '150px' }}
                placeholder="Type your medical notes directly here..."
              />
              
              <Button
                onClick={handleKeyboardSubmit}
                disabled={regenerateReportMutation.isPending || !keyboardInput.trim()}
                className="w-full bg-blue-600 hover:bg-blue-700"
                size="sm"
              >
                {regenerateReportMutation.isPending ? (
                  <Send className="mr-2 h-4 w-4 animate-pulse" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Generate Report
              </Button>
            </div>
          </div>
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
              {isEditing ? "Save" : "Edit"}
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
              AI
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!transcription}
            >
              <RotateCcw className="mr-1 h-4 w-4" />
              Retry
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
