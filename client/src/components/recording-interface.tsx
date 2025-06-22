import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import { apiRequest } from "@/lib/queryClient";
import { Mic, Square, Pause, RotateCcw, Send } from "lucide-react";

// Type declaration for clipboard permission tracking
declare global {
  interface Window {
    _clipboardPermissionGranted?: boolean;
  }
}

interface RecordingInterfaceProps {
  currentStep: string;
  onStepChange: (step: "recording" | "transcribing" | "generating" | "completed") => void;
  onTranscriptionComplete: (text: string) => void;
  patientInfo: any;
  selectedTemplate?: string;
  selectedModel: string;
  transcription: string;
  onReportGenerated: (report: any) => void;
  onClearContent?: () => void;
}

export default function RecordingInterface({
  currentStep,
  onStepChange,
  onTranscriptionComplete,
  patientInfo,
  selectedTemplate,
  selectedModel,
  transcription,
  onReportGenerated,
  onClearContent
}: RecordingInterfaceProps) {
  const { toast } = useToast();
  const audioRef = useRef<Blob | null>(null);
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

  // Combined processing for faster results
  const combinedProcessMutation = useMutation({
    mutationFn: async (audioBlob: Blob) => {
      console.log('Starting combined processing, blob size:', audioBlob.size, 'type:', audioBlob.type);
      
      let filename = "recording.webm";
      if (audioBlob.type.includes('ogg')) {
        filename = "recording.ogg";
      } else if (audioBlob.type.includes('wav')) {
        filename = "recording.wav";
      } else if (audioBlob.type.includes('mp3')) {
        filename = "recording.mp3";
      }
      
      const formData = new FormData();
      formData.append("audio", audioBlob, filename);
      if (selectedTemplate) {
        console.log("Recording Interface - Using template ID:", selectedTemplate);
        formData.append("templateId", selectedTemplate.toString());
      } else {
        console.log("Recording Interface - No template selected");
      }
      formData.append("patientInfo", JSON.stringify(patientInfo || {}));
      
      console.log('FormData created for combined processing...');
      const response = await apiRequest("POST", "/api/transcribe-and-generate", formData);
      return response.json();
    },
    onSuccess: (data) => {
      onTranscriptionComplete(data.transcription);
      onReportGenerated(data.report);
      toast({
        title: "Processing Complete",
        description: "Audio transcribed and report generated in one step.",
      });
    },
    onError: (error) => {
      // Fallback to separate processing if combined fails
      console.log('Combined processing failed, falling back to separate steps');
      const audioBlob = audioRef.current;
      if (audioBlob) {
        transcribeMutation.mutate(audioBlob);
      } else {
        onStepChange("recording");
        toast({
          title: "Processing Failed",
          description: "Unable to process audio. Please try recording again.",
          variant: "destructive",
        });
      }
    },
  });

  const transcribeMutation = useMutation({
    mutationFn: async (audioBlob: Blob) => {
      console.log('Preparing to transcribe, blob size:', audioBlob.size, 'type:', audioBlob.type);
      
      let filename = "recording.webm";
      if (audioBlob.type.includes('ogg')) {
        filename = "recording.ogg";
      } else if (audioBlob.type.includes('wav')) {
        filename = "recording.wav";
      } else if (audioBlob.type.includes('mp3')) {
        filename = "recording.mp3";
      }
      
      const formData = new FormData();
      formData.append("audio", audioBlob, filename);
      
      console.log('FormData created with filename:', filename, 'sending to server...');
      const response = await apiRequest("POST", "/api/transcribe", formData);
      return response.json();
    },
    onSuccess: (data) => {
      // Only process if this is a step 2 transcription (not step 5)
      if (data.text && !data.filename?.includes('ai-feedback-voice-input')) {
        onTranscriptionComplete(data.text);
        // Auto-trigger report generation after transcription
        setTimeout(() => {
          onStepChange("generating");
          generateReportMutation.mutate();
        }, 500);
        toast({
          title: "Transcription Complete",
          description: "Audio has been successfully transcribed.",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Transcription Failed",
        description: "Failed to transcribe audio. Please try again.",
        variant: "destructive",
      });
    },
  });

  const generateReportMutation = useMutation({
    mutationFn: async () => {
      console.log("Generate Report - Using template ID:", selectedTemplate);
      console.log("Generate Report - Transcription:", transcription?.substring(0, 100) + "...");
      const response = await apiRequest("POST", "/api/generate-report", {
        transcription,
        templateId: selectedTemplate,
        patientInfo,
        model: selectedModel
      });
      return response.json();
    },
    onSuccess: (data) => {
      onReportGenerated(data.report);
      toast({
        title: "Report Generated",
        description: "Medical report has been successfully generated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Report Generation Failed",
        description: "Failed to generate report. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleStartRecording = async () => {
    try {
      // Pre-authorize clipboard access in user interaction context
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(""); // Empty write to establish permission
          console.log('Clipboard permission established');
          // Store permission state in window for later use
          window._clipboardPermissionGranted = true;
        } catch (err) {
          console.log('Clipboard permission not available');
          window._clipboardPermissionGranted = false;
        }
      } else {
        window._clipboardPermissionGranted = false;
      }
      
      // Clear previous content when starting new recording
      if (onClearContent) {
        onClearContent();
      }
      // Reset step to recording to ensure clean state
      onStepChange("recording");
      await startRecording();
    } catch (error) {
      toast({
        title: "Recording Failed",
        description: "Could not access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
  };

  const handleStopRecording = () => {
    stopRecording();
  };

  useEffect(() => {
    const handleRecordingStopped = (event: any) => {
      const { audioBlob } = event.detail;
      console.log('Recording stopped, audioBlob:', audioBlob, 'size:', audioBlob?.size);
      if (audioBlob && audioBlob.size > 0) {
        onStepChange("transcribing");
        // Store audioBlob for potential fallback
        audioRef.current = audioBlob;
        // Use regular transcription for now (combined processing has issues)
        transcribeMutation.mutate(audioBlob);
      } else {
        console.error('No valid audio blob received');
      }
    };

    window.addEventListener('recordingStopped', handleRecordingStopped);
    return () => window.removeEventListener('recordingStopped', handleRecordingStopped);
  }, [onStepChange, combinedProcessMutation]);

  const handlePauseResume = () => {
    if (isPaused) {
      resumeRecording();
    } else {
      pauseRecording();
    }
  };

  const handleRestart = () => {
    reset();
    onStepChange("recording");
  };

  const handleStopAndSubmit = () => {
    handleStopRecording();
    // The audio processing will be triggered automatically via the useEffect
  };

  useEffect(() => {
    if (transcription && currentStep === "generating") {
      generateReportMutation.mutate();
    }
  }, [transcription, currentStep]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getRecordingStatus = () => {
    if (transcribeMutation.isPending) return { text: "Transcribing audio", color: "text-yellow-600" };
    if (generateReportMutation.isPending) return { text: "Generating Report", color: "text-blue-600" };
    if (isRecording && !isPaused) return { text: "Recording", color: "text-red-600" };
    if (isPaused) return { text: "Paused", color: "text-yellow-600" };
    return { text: "Ready to record audio", color: "text-green-600" };
  };

  const status = getRecordingStatus();

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">步驟2 按下錄音鍵 由本機電腦麥克風進行語音轉譯 純中、純英、中英文夾雜都可以</h3>
        </div>

        {/* Audio Visualization */}
        <div className="mb-6">
          <div className="bg-gray-50 rounded-lg p-6 h-32 flex items-center justify-center">
            {isRecording ? (
              <div className="flex items-end space-x-1">
                {[...Array(8)].map((_, i) => (
                  <div
                    key={i}
                    className="w-1 bg-medical-blue rounded audio-bar"
                    style={{ animationDelay: `${i * 0.1}s` }}
                  />
                ))}
              </div>
            ) : (
              <span className="text-gray-500">Ready to record audio</span>
            )}
          </div>
        </div>

        {/* Recording Controls */}
        <div className="flex items-center justify-center space-x-4 mb-6">
          {!isRecording ? (
            <Button
              onClick={handleStartRecording}
              className="w-32 h-32 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-lg flex flex-col items-center justify-center"
              disabled={transcribeMutation.isPending || generateReportMutation.isPending}
            >
              <span className="text-2xl font-bold">錄音</span>
            </Button>
          ) : (
            <Button
              onClick={handleStopRecording}
              className="w-32 h-32 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-lg animate-pulse flex flex-col items-center justify-center"
            >
              <span className="text-2xl font-bold">停止</span>
            </Button>
          )}
          
          <Button
            onClick={handlePauseResume}
            className="w-32 h-32 rounded-full bg-gray-300 hover:bg-gray-400 text-gray-700 flex flex-col items-center justify-center"
            disabled={!isRecording}
          >
            <span className="text-2xl font-bold">暫停</span>
          </Button>
          
          {isRecording ? (
            <Button
              onClick={handleStopAndSubmit}
              className="w-32 h-32 rounded-full bg-green-500 hover:bg-green-600 text-white flex flex-col items-center justify-center"
              disabled={transcribeMutation.isPending || generateReportMutation.isPending}
            >
              <span className="text-2xl font-bold">送出</span>
            </Button>
          ) : (
            <Button
              onClick={handleRestart}
              className="w-32 h-32 rounded-full bg-gray-300 hover:bg-gray-400 text-gray-700 flex flex-col items-center justify-center"
            >
              <span className="text-2xl font-bold">重置</span>
            </Button>
          )}
        </div>


      </CardContent>
    </Card>
  );
}
