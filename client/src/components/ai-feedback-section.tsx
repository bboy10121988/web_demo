import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, FileText, Mic, Square } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
// Remove shared audio recorder to prevent interference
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
        reportContent: typeof reportContent === 'string' ? reportContent : JSON.stringify(reportContent, null, 2),
        feedback: userFeedback,
        templateId: selectedTemplate,
        model: selectedModel
      });
      return response.json();
    },
    onSuccess: (data) => {
      onReportImproved(data.improvedReport);
      setFeedback("");
      
      // Auto-copy the improved report
      navigator.clipboard.writeText(data.improvedReport).then(() => {
        toast({
          title: "Report Improved & Copied",
          description: "Report has been rephrased based on your feedback and copied to clipboard.",
        });
      }).catch(() => {
        toast({
          title: "Report Improved",
          description: "Report has been rephrased. Please copy manually if needed.",
        });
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
    
    if (!selectedTemplate) {
      toast({
        title: "No Template Selected",
        description: "Please select a template to use AI features.",
        variant: "destructive",
      });
      return;
    }

    if (action === "improve-report") {
      if (!reportContent) {
        toast({
          title: "No Report",
          description: "Please generate a report first before providing feedback.",
          variant: "destructive",
        });
        return;
      }
      feedbackMutation.mutate(feedback);
    } else {
      promptModifyMutation.mutate(feedback);
    }
  };

  return (
    <Card className="w-full hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-center mb-3">
          <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">步驟5 請AI修正報告(更詳細、更簡明、去除第2點...) 或修改目前模板以符合需求</h3>
        </div>
        
        <div className="space-y-3">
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
              disabled={
                (feedbackMutation.isPending || promptModifyMutation.isPending) || 
                !feedback.trim()
              }
              className="bg-blue-600 hover:bg-blue-700"
              size="sm"
            >
              {promptModifyMutation.isPending ? (
                <FileText className="mr-1 h-3 w-3 animate-pulse" />
              ) : (
                <FileText className="mr-1 h-3 w-3" />
              )}
              修改模板
            </Button>
            
            <Button
              onClick={() => handleAction("improve-report")}
              disabled={
                (feedbackMutation.isPending || promptModifyMutation.isPending) || 
                !feedback.trim() || 
                !reportContent
              }
              className="bg-purple-600 hover:bg-purple-700"
              size="sm"
            >
              {feedbackMutation.isPending ? (
                <Send className="mr-1 h-3 w-3 animate-pulse" />
              ) : (
                <Send className="mr-1 h-3 w-3" />
              )}
              優化報告
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}