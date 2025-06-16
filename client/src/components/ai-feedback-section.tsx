import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquare, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface AIFeedbackSectionProps {
  reportContent: any;
  selectedTemplate?: number;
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
  const { toast } = useToast();

  // AI feedback mutation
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

  const handleFeedbackSubmit = () => {
    if (!feedback.trim()) {
      toast({
        title: "No Feedback",
        description: "Please provide feedback for the AI to improve the report.",
        variant: "destructive",
      });
      return;
    }
    
    if (!selectedTemplate) {
      toast({
        title: "No Template Selected",
        description: "Please select a template to use AI feedback.",
        variant: "destructive",
      });
      return;
    }

    if (!reportContent) {
      toast({
        title: "No Report",
        description: "Please generate a report first before providing feedback.",
        variant: "destructive",
      });
      return;
    }

    feedbackMutation.mutate(feedback);
  };

  return (
    <Card className="w-full">
      <CardContent className="p-6">
        <div className="flex items-center mb-4">
          <MessageSquare className="mr-2 h-5 w-5 text-purple-600" />
          <h3 className="text-lg font-medium text-gray-900">AI Feedback</h3>
        </div>
        
        <p className="text-sm text-gray-600 mb-4">
          Tell the AI how to improve the generated report:
        </p>
        
        <div className="space-y-4">
          <Textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Example: Make it more concise, add more technical details, change the tone to be more formal, include more specific measurements..."
            className="text-sm h-24 resize-none"
            disabled={!reportContent}
          />
          
          <div className="flex justify-end">
            <Button
              onClick={handleFeedbackSubmit}
              disabled={feedbackMutation.isPending || !reportContent || !feedback.trim()}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {feedbackMutation.isPending ? (
                <Send className="mr-2 h-4 w-4 animate-pulse" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              Improve Report
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}