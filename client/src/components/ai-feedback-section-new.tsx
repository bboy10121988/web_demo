import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, FileText, Mic, Square } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { PromptTemplate } from "@shared/schema";

interface AIFeedbackSectionProps {
  reportContent: any;
  selectedTemplate?: string;
  selectedModel?: string;
  onReportImproved: (improvedReport: string) => void;
}

export default function AIFeedbackSection({
  reportContent,
  selectedTemplate,
  selectedModel = "gpt-4o",
  onReportImproved
}: AIFeedbackSectionProps) {
  const [feedback, setFeedback] = useState("");
  const [actionType, setActionType] = useState<"improve-report" | "modify-prompt">("improve-report");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Step 5 independent recording system - completely isolated
  const [isStep5Recording, setIsStep5Recording] = useState(false);
  const [step5MediaRecorder, setStep5MediaRecorder] = useState<MediaRecorder | null>(null);
  const [step5AudioBlob, setStep5AudioBlob] = useState<Blob | null>(null);
  const [step5Stream, setStep5Stream] = useState<MediaStream | null>(null);

  const { data: templates = [] } = useQuery<PromptTemplate[]>({
    queryKey: ["/api/prompt-templates"],
  });

  // Step 5 specific audio transcription - completely isolated
  const step5TranscribeMutation = useMutation({
    mutationFn: async (audioBlob: Blob) => {
      const formData = new FormData();
      formData.append("audio", audioBlob, "step5-voice-input.webm");
      const response = await apiRequest("POST", "/api/transcribe-step5", formData);
      return response.json();
    },
    onSuccess: (data) => {
      const transcribedText = data.text;
      console.log("Step 5: Transcription completed, text:", transcribedText);
      // ONLY set feedback text - no other actions whatsoever
      setFeedback(transcribedText);
      setIsTranscribing(false);
      setStep5AudioBlob(null);
      setProcessedBlob(null);
    },
    onError: (error) => {
      setIsTranscribing(false);
      setProcessedBlob(null);
      setStep5AudioBlob(null);
      console.error("Step 5 transcription failed:", error);
    },
  });

  // AI feedback mutation for improving reports
  const feedbackMutation = useMutation({
    mutationFn: async (userFeedback: string) => {
      const response = await apiRequest("POST", "/api/ai-feedback", {
        reportContent,
        feedback: userFeedback,
        templateId: selectedTemplate,
        model: selectedModel
      });
      return response.json();
    },
    onSuccess: (data) => {
      onReportImproved(data.improvedReport);
      setFeedback("");
      
      toast({
        title: "Report Improved",
        description: "The report has been enhanced based on your feedback.",
      });
    },
    onError: (error) => {
      toast({
        title: "AI Feedback Failed",
        description: "Unable to process feedback. Please try again.",
        variant: "destructive",
      });
    },
  });

  // AI mutation for modifying prompts
  const promptModifyMutation = useMutation({
    mutationFn: async (userInstructions: string) => {
      const response = await apiRequest("POST", "/api/ai-modify-prompt", {
        templateId: selectedTemplate,
        instructions: userInstructions,
        model: selectedModel
      });
      return response.json();
    },
    onSuccess: (data) => {
      setFeedback("");
      queryClient.invalidateQueries({ queryKey: ["/api/prompt-templates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/prompt-templates/active"] });
      
      toast({
        title: "Prompt Template Modified",
        description: `Template "${data.templateName}" has been updated based on your instructions.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Prompt Modification Failed",
        description: "Unable to modify prompt template. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Step 5 independent recording handlers
  const handleStep5StartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setStep5Stream(stream);
      
      const mediaRecorder = new MediaRecorder(stream);
      setStep5MediaRecorder(mediaRecorder);
      
      const chunks: BlobPart[] = [];
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm;codecs=opus' });
        setStep5AudioBlob(blob);
        
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
        setStep5Stream(null);
      };
      
      mediaRecorder.start();
      setIsStep5Recording(true);
    } catch (error) {
      toast({
        title: "錄音失敗",
        description: "無法存取麥克風，請檢查權限設定",
        variant: "destructive",
      });
    }
  };

  const handleStep5StopRecording = () => {
    if (step5MediaRecorder && step5MediaRecorder.state === 'recording') {
      step5MediaRecorder.stop();
      setIsStep5Recording(false);
    }
  };

  // State to track if current blob has been processed
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null);

  // Step 5 voice input - only trigger once per recording session
  useEffect(() => {
    if (step5AudioBlob && 
        step5AudioBlob.size > 0 && 
        !isStep5Recording && 
        !isTranscribing && 
        processedBlob !== step5AudioBlob) {
      
      console.log("Step 5: Starting transcription for blob size:", step5AudioBlob.size);
      setProcessedBlob(step5AudioBlob);
      setIsTranscribing(true);
      step5TranscribeMutation.mutate(step5AudioBlob);
    }
  }, [step5AudioBlob, isStep5Recording]); // Use step 5 specific variables

  const handleAction = (action: "improve-report" | "modify-prompt") => {
    if (!feedback.trim()) {
      const actionName = action === "improve-report" ? "feedback" : "instructions";
      toast({
        title: `No ${actionName}`,
        description: `Please provide ${actionName} for the AI to process.`,
        variant: "destructive",
      });
      return;
    }

    if (action === "improve-report") {
      feedbackMutation.mutate(feedback);
    } else {
      promptModifyMutation.mutate(feedback);
    }
  };

  return (
    <Card className="hover:shadow-md transition-shadow duration-200 border-2 border-gray-300">
      <CardHeader>
        <CardTitle className="text-xl font-extrabold text-slate-800 tracking-tight">
          步驟5 請AI修正報告(更詳細、更簡明、去除第2點...) 或修改目前模板以符合需求
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-4">
          {/* Action Type Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">選擇動作類型:</label>
            <Select value={actionType} onValueChange={(value: "improve-report" | "modify-prompt") => setActionType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="improve-report">優化當前報告</SelectItem>
                <SelectItem value="modify-prompt">修改目前使用的模板</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {/* Feedback Input with Voice Recording */}
          <div className="relative">
            <Textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder={isTranscribing ? "正在轉錄語音..." : isStep5Recording ? "錄音中..." : "輸入您的指示，或點擊麥克風使用語音輸入..."}
              className="text-sm h-16 resize-none pr-12"
              disabled={isStep5Recording || isTranscribing}
            />
            
            {/* Voice Recording Button */}
            <div className="absolute right-2 top-2">
              {!isStep5Recording ? (
                <Button
                  onClick={handleStep5StartRecording}
                  disabled={isTranscribing || step5TranscribeMutation.isPending}
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 hover:bg-blue-50"
                >
                  <Mic className="h-4 w-4 text-blue-600" />
                </Button>
              ) : (
                <Button
                  onClick={handleStep5StopRecording}
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 hover:bg-red-50 animate-pulse"
                >
                  <Square className="h-4 w-4 text-red-600" />
                </Button>
              )}
            </div>
            
            {/* Recording Status Display */}
            {isStep5Recording && (
              <div className="absolute right-12 top-2 text-xs text-red-600 font-mono">
                錄音中
              </div>
            )}
          </div>
          
          <div className="flex justify-end gap-2">
            <Button
              onClick={() => handleAction("modify-prompt")}
              disabled={feedbackMutation.isPending || promptModifyMutation.isPending || !feedback.trim()}
              variant="outline"
              size="sm"
            >
              <FileText className="mr-1 h-4 w-4" />
              修改模板
            </Button>
            <Button
              onClick={() => handleAction("improve-report")}
              disabled={feedbackMutation.isPending || promptModifyMutation.isPending || !feedback.trim()}
              size="sm"
            >
              <Send className="mr-1 h-4 w-4" />
              優化報告
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}