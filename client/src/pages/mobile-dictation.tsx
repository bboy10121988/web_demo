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
  const [selectedTemplate, setSelectedTemplate] = useState<string | undefined>();
  const [selectedModel, setSelectedModel] = useState<string>("gpt-4o");
  const [transcription, setTranscription] = useState("");
  const [reportContent, setReportContent] = useState<any>(null);
  const [currentStep, setCurrentStep] = useState<"recording" | "transcribing" | "generating" | "completed">("recording");
  const [pendingSubmission, setPendingSubmission] = useState(false);
  const { toast } = useToast();
  
  // Extract session ID from URL for desktop synchronization
  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get('session') || '';
  
  // Sync hook for desktop communication
  const { sendSync, isConnected } = useWebSocket(sessionId);

  const {
    isRecording,
    isPaused,
    duration,
    audioBlob,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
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
      
      if (selectedTemplate && selectedTemplate !== "ai-selection") {
        formData.append('templateId', selectedTemplate);
      } else if (selectedTemplate === "ai-selection") {
        formData.append('templateId', 'ai-selection');
      }
      
      if (selectedModel) {
        formData.append('model', selectedModel);
      }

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
      
      // Sync with desktop
      if (sessionId) {
        await sendSync({
          transcription: data.transcription,
          report: data.report,
          step: "completed"
        });
      }
      
      toast({
        title: "Success",
        description: "Audio transcribed and report generated successfully.",
      });
    },
    onError: (error) => {
      console.error('Transcription error:', error);
      toast({
        title: "Error",
        description: "Failed to transcribe audio and generate report.",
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
        title: "Recording Error",
        description: "Could not access microphone. Please check permissions.",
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
        title: "Copied",
        description: "Content copied to clipboard successfully.",
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy to clipboard.",
        variant: "destructive",
      });
    }
  };

  const getStatusText = () => {
    if (currentStep === "transcribing") return "Transcribing audio...";
    if (currentStep === "generating") return "Generating report...";
    if (currentStep === "completed") return "Completed";
    if (isRecording && !isPaused) return "Recording...";
    if (isPaused) return "Paused";
    return "Ready to record";
  };

  const getStatusColor = () => {
    if (currentStep === "transcribing" || currentStep === "generating") return "bg-blue-500";
    if (currentStep === "completed") return "bg-green-500";
    if (isRecording && !isPaused) return "bg-red-500";
    if (isPaused) return "bg-yellow-500";
    return "bg-gray-500";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
      <div className="max-w-md mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">MedScribe Mobile</h1>
          <p className="text-sm text-gray-600 mb-3">Remote Microphone for Desktop</p>
          
          {/* Connection Status */}
          {sessionId && (
            <div className="mb-3">
              <Badge variant="outline" className="text-xs">
                {isConnected ? "🟢 Connected to Desktop" : "🔄 Connecting..."}
              </Badge>
            </div>
          )}
          
          <Badge className={`${getStatusColor()} text-white px-3 py-1`}>
            {getStatusText()}
          </Badge>
        </div>

        {/* Template Selection */}
        <Card>
          <CardContent className="p-4">
            <h3 className="text-lg font-semibold mb-3">Report Template</h3>
            <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
              <SelectTrigger>
                <SelectValue placeholder="Select template" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ai-selection">🤖 AI Selection</SelectItem>
                {templates.map((template) => (
                  <SelectItem key={template.id} value={template.id.toString()}>
                    {template.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Recording Controls */}
        <Card>
          <CardContent className="p-6">
            <div className="text-center space-y-4">
              {duration > 0 && (
                <div className="text-xl font-mono text-gray-700">
                  {AudioUtils.formatDuration(duration)}
                </div>
              )}
              
              <div className="flex justify-center space-x-4">
                {!isRecording && !audioBlob && (
                  <Button
                    onClick={handleStartRecording}
                    size="lg"
                    className="bg-red-500 hover:bg-red-600 text-white rounded-full w-16 h-16"
                  >
                    <Mic className="h-8 w-8" />
                  </Button>
                )}

                {isRecording && (
                  <>
                    <Button
                      onClick={isPaused ? resumeRecording : pauseRecording}
                      size="lg"
                      variant="outline"
                      className="rounded-full w-12 h-12"
                    >
                      {isPaused ? <Play className="h-6 w-6" /> : <Pause className="h-6 w-6" />}
                    </Button>
                    
                    <Button
                      onClick={handleStopAndSubmit}
                      size="lg"
                      className="bg-green-500 hover:bg-green-600 text-white rounded-full w-12 h-12"
                      disabled={transcribeAndGenerateMutation.isPending}
                    >
                      <Send className="h-6 w-6" />
                    </Button>
                  </>
                )}

                {audioBlob && !isRecording && currentStep === "recording" && (
                  <>
                    <Button
                      onClick={handleStopAndSubmit}
                      size="lg"
                      className="bg-green-500 hover:bg-green-600 text-white rounded-full w-12 h-12"
                      disabled={transcribeAndGenerateMutation.isPending}
                    >
                      <Send className="h-6 w-6" />
                    </Button>
                    
                    <Button
                      onClick={handleNewRecording}
                      size="lg"
                      variant="outline"
                      className="rounded-full w-12 h-12"
                    >
                      <Square className="h-6 w-6" />
                    </Button>
                  </>
                )}

                {currentStep === "completed" && (
                  <Button
                    onClick={handleNewRecording}
                    size="lg"
                    className="bg-blue-500 hover:bg-blue-600 text-white rounded-full w-16 h-16"
                  >
                    <Mic className="h-8 w-8" />
                  </Button>
                )}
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

        {/* Transcription */}
        {transcription && (
          <Card>
            <CardContent className="p-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold">Transcription</h3>
                <Button
                  onClick={() => copyToClipboard(transcription)}
                  size="sm"
                  variant="outline"
                >
                  Copy
                </Button>
              </div>
              <Textarea
                value={transcription}
                readOnly
                className="min-h-[100px] text-sm"
              />
            </CardContent>
          </Card>
        )}

        {/* Generated Report */}
        {reportContent && (
          <Card>
            <CardContent className="p-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold">Generated Report</h3>
                <Button
                  onClick={() => copyToClipboard(reportContent)}
                  size="sm"
                  variant="outline"
                >
                  Copy
                </Button>
              </div>
              <Textarea
                value={reportContent}
                readOnly
                className="min-h-[200px] text-sm"
              />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}