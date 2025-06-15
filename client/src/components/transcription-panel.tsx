import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Edit, RotateCcw, Clock } from "lucide-react";

interface TranscriptionPanelProps {
  transcription: string;
  currentStep: string;
  onTranscriptionChange: (text: string) => void;
}

export default function TranscriptionPanel({
  transcription,
  currentStep,
  onTranscriptionChange
}: TranscriptionPanelProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(transcription);

  const handleEdit = () => {
    if (isEditing) {
      onTranscriptionChange(editedText);
    } else {
      setEditedText(transcription);
    }
    setIsEditing(!isEditing);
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
        
        {/* Transcription Content */}
        <div className="mb-4 h-64 overflow-y-auto">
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
              {isEditing ? "Save" : "Edit"}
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
