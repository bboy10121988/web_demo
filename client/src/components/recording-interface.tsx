import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import { apiRequest } from "@/lib/queryClient";
import { Mic, Square, Pause, RotateCcw } from "lucide-react";

interface RecordingInterfaceProps {
  currentStep: string;
  onStepChange: (step: "recording" | "transcribing" | "generating" | "completed") => void;
  onTranscriptionComplete: (text: string) => void;
  patientInfo: any;
  selectedTemplate?: number;
  transcription: string;
  onReportGenerated: (report: any) => void;
}

export default function RecordingInterface({
  currentStep,
  onStepChange,
  onTranscriptionComplete,
  patientInfo,
  selectedTemplate,
  transcription,
  onReportGenerated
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
        formData.append("templateId", selectedTemplate.toString());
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
      const response = await apiRequest("POST", "/api/generate-report", {
        transcription,
        templateId: selectedTemplate,
        patientInfo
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
    if (transcribeMutation.isPending) return { text: "Transcribing", color: "text-yellow-600" };
    if (generateReportMutation.isPending) return { text: "Generating Report", color: "text-blue-600" };
    if (isRecording && !isPaused) return { text: "Recording", color: "text-red-600" };
    if (isPaused) return { text: "Paused", color: "text-yellow-600" };
    return { text: "Ready", color: "text-green-600" };
  };

  const status = getRecordingStatus();

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900">Audio Recording</h3>
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${isRecording && !isPaused ? 'bg-red-500 animate-pulse' : 'bg-gray-300'}`}></div>
            <span className={`text-sm font-medium ${status.color}`}>{status.text}</span>
          </div>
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
              className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-lg"
              disabled={transcribeMutation.isPending || generateReportMutation.isPending}
            >
              <Mic className="h-6 w-6" />
            </Button>
          ) : (
            <Button
              onClick={handleStopRecording}
              className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-lg animate-pulse"
            >
              <Square className="h-6 w-6" />
            </Button>
          )}
          
          <Button
            onClick={handlePauseResume}
            className="w-12 h-12 rounded-full bg-gray-300 hover:bg-gray-400 text-gray-700"
            disabled={!isRecording}
          >
            <Pause className="h-4 w-4" />
          </Button>
          
          <Button
            onClick={handleRestart}
            className="w-12 h-12 rounded-full bg-gray-300 hover:bg-gray-400 text-gray-700"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>

        {/* Recording Stats */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-2xl font-bold text-gray-900">{formatDuration(duration)}</p>
            <p className="text-sm text-gray-500">Duration</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-2xl font-bold text-gray-900">HD</p>
            <p className="text-sm text-gray-500">Quality</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-2xl font-bold text-gray-900">
              {audioBlob ? `${(audioBlob.size / 1024 / 1024).toFixed(1)}MB` : "0MB"}
            </p>
            <p className="text-sm text-gray-500">File Size</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
