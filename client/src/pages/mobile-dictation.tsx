import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import { useWebSocket } from "@/hooks/useWebSocket";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Mic, Square, Pause, Play, Send } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { AudioUtils } from "@/lib/audio-utils";
import type { PromptTemplate } from "@shared/schema";

export default function MobileDictationPage() {
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [transcription, setTranscription] = useState("");
  const [reportContent, setReportContent] = useState<any>(null);
  const [currentStep, setCurrentStep] = useState<"recording" | "transcribing" | "generating" | "completed">("recording");
  const [pendingSubmission, setPendingSubmission] = useState(false);
  const { toast } = useToast();
  
  // Extract session ID from URL for desktop synchronization
  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get('session') || '';
  
  // Sync hook for desktop communication
  const { sendSync, isConnected, onUpdate } = useWebSocket(sessionId);
  
  // Debug mobile page loading
  useEffect(() => {
    console.log('Mobile page loaded successfully');
    console.log('Mobile URL params:', window.location.search);
    console.log('Mobile session ID:', sessionId);
    console.log('Mobile current URL:', window.location.href);
    console.log('Mobile initial selectedTemplate:', selectedTemplate);
  }, [sessionId]);

  // Debug template state changes
  useEffect(() => {
    console.log('Mobile selectedTemplate state changed to:', selectedTemplate);
  }, [selectedTemplate]);
  
  useEffect(() => {
    console.log('Mobile WebSocket connection status:', isConnected);
  }, [isConnected]);
  
  // Listen for desktop template selection updates
  useEffect(() => {
    onUpdate((data: any) => {
      console.log('Mobile received full sync data:', data);
      if (data.selectedTemplate !== undefined) {
        setSelectedTemplate(data.selectedTemplate);
        console.log('Mobile updated template to:', data.selectedTemplate);
      }
      if (data.transcription !== undefined) {
        setTranscription(data.transcription);
      }
      if (data.report !== undefined) {
        setReportContent(data.report);
      }
      if (data.step !== undefined) {
        setCurrentStep(data.step as "recording" | "transcribing" | "generating" | "completed");
      }
    });
  }, [onUpdate]);

  const {
    isRecording,
    duration,
    audioBlob,
    startRecording,
    stopRecording,
    reset
  } = useAudioRecorder();

  const { data: templates = [] } = useQuery<PromptTemplate[]>({
    queryKey: ["/api/prompt-templates/active"],
    refetchOnWindowFocus: true,
  });

  const transcribeAndGenerateMutation = useMutation({
    mutationFn: async (audioBlob: Blob) => {
      const formData = new FormData();
      const convertedBlob = await AudioUtils.convertBlobToWav(audioBlob);
      formData.append('audio', convertedBlob, 'recording.wav');
      
      // Use synced template from desktop - must have valid template
      if (!selectedTemplate) {
        console.error('No template selected from desktop, aborting recording');
        throw new Error('請先在桌面版選擇模板');
      }
      formData.append('templateId', selectedTemplate);
      formData.append('model', 'gpt-4o');
      console.log('Mobile using template ID:', selectedTemplate);

      const response = await fetch('/api/transcribe-and-generate', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response.json();
    },
    onSuccess: async (data) => {
      setTranscription(data.transcription);
      setReportContent(data.report);
      setCurrentStep("completed");
      
      // Sync with desktop immediately
      if (sessionId) {
        try {
          await sendSync({
            transcription: data.transcription,
            report: data.report,
            step: "completed"
          });
          console.log('Successfully synced to desktop:', { transcription: data.transcription, report: data.report });
        } catch (error) {
          console.error('Sync error:', error);
        }
      }
      
      toast({
        title: "已發送到桌面版",
        description: "音頻處理完成並成功發送到桌面版。",
      });
    },
    onError: (error) => {
      console.error('Transcription error:', error);
      toast({
        title: "錯誤",
        description: error.message || "音頻轉譯和報告生成失敗。",
        variant: "destructive",
      });
      setCurrentStep("recording");
    },
  });

  // Listen for recording stopped event to submit audio
  useEffect(() => {
    const handleRecordingStopped = async (event: CustomEvent) => {
      if (pendingSubmission && event.detail.audioBlob) {
        setCurrentStep("transcribing");
        
        // Sync transcribing step with desktop
        if (sessionId) {
          await sendSync({ step: "transcribing" });
        }
        
        transcribeAndGenerateMutation.mutate(event.detail.audioBlob);
        setPendingSubmission(false);
      }
    };

    window.addEventListener('recordingStopped', handleRecordingStopped as any);
    return () => {
      window.removeEventListener('recordingStopped', handleRecordingStopped as any);
    };
  }, [pendingSubmission, transcribeAndGenerateMutation, sessionId, sendSync]);

  // Also handle when audioBlob becomes available
  useEffect(() => {
    if (audioBlob && pendingSubmission) {
      setCurrentStep("transcribing");
      
      // Sync transcribing step with desktop
      if (sessionId) {
        sendSync({ step: "transcribing" });
      }
      
      transcribeAndGenerateMutation.mutate(audioBlob);
      setPendingSubmission(false);
    }
  }, [audioBlob, pendingSubmission, transcribeAndGenerateMutation, sessionId, sendSync]);

  const handleStartRecording = async () => {
    try {
      await startRecording();
      setCurrentStep("recording");
      setTranscription("");
      setReportContent(null);
      
      // Sync recording start with desktop
      if (sessionId) {
        await sendSync({ step: "recording" });
      }
    } catch (error) {
      toast({
        title: "錄音錯誤",
        description: "無法存取麥克風。請檢查權限設定。",
        variant: "destructive",
      });
    }
  };

  const handleStopAndSubmit = () => {
    if (isRecording) {
      setPendingSubmission(true);
      stopRecording();
    } else if (audioBlob) {
      // If already stopped and we have audio, submit directly
      setCurrentStep("transcribing");
      transcribeAndGenerateMutation.mutate(audioBlob);
    }
  };

  const handleNewRecording = () => {
    reset();
    setCurrentStep("recording");
    setTranscription("");
    setReportContent(null);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "已複製",
        description: "內容已成功複製到剪貼簿。",
      });
    } catch (error) {
      toast({
        title: "複製失敗",
        description: "無法複製到剪貼簿。",
        variant: "destructive",
      });
    }
  };

  const getStatusText = () => {
    if (currentStep === "transcribing") return "正在轉譯音頻...";
    if (currentStep === "generating") return "正在生成報告...";
    if (currentStep === "completed") return "已發送到桌面版";
    if (isRecording) return "錄音中 - 點擊發送";
    return "點擊錄音";
  };

  const getStatusColor = () => {
    if (currentStep === "transcribing" || currentStep === "generating") return "bg-blue-500";
    if (currentStep === "completed") return "bg-green-500";
    if (isRecording) return "bg-red-500";
    return "bg-red-500";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
      <div className="max-w-md mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">UltraNeuron Mobile</h1>
          
          {/* Connection Status */}
          <div className="mb-4">
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
              isConnected ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
            }`}>
              <div className={`w-2 h-2 rounded-full mr-2 ${
                isConnected ? 'bg-green-500' : 'bg-yellow-500'
              }`}></div>
              請按下錄音鈕開始錄音
            </div>
          </div>

        </div>

        {/* Template Status */}
        <div className="mb-4 text-center">
          <div className="p-3 rounded-lg border">
            <div className="text-sm text-gray-600 mb-1">模板同步狀態</div>
            {selectedTemplate ? (
              <div className="text-green-600 font-medium">
                ✓ 已同步模板 (ID: {selectedTemplate})
              </div>
            ) : (
              <div className="text-orange-600 font-medium">
                ⏳ 等待桌面版模板同步...
              </div>
            )}
            <div className="text-xs text-gray-500 mt-1">
              除錯: selectedTemplate = "{selectedTemplate}"
            </div>
          </div>
        </div>

        {/* Recording Controls */}
        <Card>
          <CardContent className="p-6">
            <div className="text-center space-y-4">
              {duration > 0 && (
                <div className="text-xl font-mono text-gray-700">
                  {AudioUtils.formatDuration(duration)}
                </div>
              )}
              
              <div className="flex justify-center">
                <Button
                  onClick={() => {
                    console.log('Mobile button clicked, selectedTemplate:', selectedTemplate);
                    if (!selectedTemplate) {
                      toast({
                        title: "等待模板同步",
                        description: "請先在桌面版選擇模板，等待同步完成。",
                        variant: "destructive",
                      });
                      return;
                    }
                    if (isRecording) {
                      handleStopAndSubmit();
                    } else {
                      handleStartRecording();
                    }
                  }}
                  size="lg"
                  className="bg-red-500 hover:bg-red-600 text-white rounded-full w-64 h-64"
                  disabled={transcribeAndGenerateMutation.isPending}
                >
                  {isRecording ? (
                    <span className="text-6xl font-bold">錄音中</span>
                  ) : (
                    <Mic style={{ width: '14rem', height: '14rem' }} />
                  )}
                </Button>
              </div>

              {transcribeAndGenerateMutation.isPending && (
                <div className="flex items-center justify-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  <span className="text-sm text-gray-600">Processing...</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>


      </div>
    </div>
  );
}