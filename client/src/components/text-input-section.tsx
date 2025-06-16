import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Keyboard, Send, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface TextInputSectionProps {
  selectedTemplate?: string;
  selectedModel?: string;
  onReportGenerated?: (report: any) => void;
  onClearContent?: () => void;
}

export default function TextInputSection({
  selectedTemplate,
  selectedModel = "gpt-4o",
  onReportGenerated,
  onClearContent
}: TextInputSectionProps) {
  const [keyboardInput, setKeyboardInput] = useState("");
  const [isUsingKeyboard, setIsUsingKeyboard] = useState(false);
  const { toast } = useToast();

  // AI generate report mutation
  const generateReportMutation = useMutation({
    mutationFn: async (transcriptionText: string) => {
      const templateId = selectedTemplate === "ai-selection" ? "ai-selection" : (selectedTemplate || undefined);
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
        title: "Report Generated",
        description: "New report generated from text input.",
      });
    },
    onError: (error) => {
      toast({
        title: "Generation Failed",
        description: "Failed to generate report. Please try again.",
        variant: "destructive",
      });
    },
  });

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

    generateReportMutation.mutate(keyboardInput);
  };

  const handleNewText = () => {
    setKeyboardInput("");
    setIsUsingKeyboard(false);
    if (onClearContent) {
      onClearContent();
    }
    toast({
      title: "Content Cleared",
      description: "All sections have been cleared for new input.",
    });
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">Text Input</h3>
          <div className="flex items-center space-x-2">
            <Keyboard className="h-4 w-4 text-blue-600" />
          </div>
        </div>
        
        <div className="space-y-4">
          <Textarea
            value={keyboardInput}
            onChange={(e) => handleKeyboardInputChange(e.target.value)}
            className="resize-none min-h-[200px] overflow-y-auto"
            style={{
              height: Math.max(200, Math.min(600, keyboardInput.split('\n').length * 24 + 50)) + 'px'
            }}
            placeholder="Type your medical notes directly here..."
          />
          
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              {keyboardInput.length} characters
            </div>
            <div className="flex items-center space-x-2">
              <Button
                onClick={handleNewText}
                variant="outline"
                size="sm"
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                New Text
              </Button>
              <Button
                onClick={handleKeyboardSubmit}
                disabled={generateReportMutation.isPending || !keyboardInput.trim()}
                className="bg-blue-600 hover:bg-blue-700"
                size="sm"
              >
                {generateReportMutation.isPending ? (
                  <Send className="mr-2 h-4 w-4 animate-pulse" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Generate Report
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}