import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageSquare, Send, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { PromptTemplate } from "@shared/schema";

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
  const [actionType, setActionType] = useState<"improve-report" | "modify-prompt">("improve-report");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: templates = [] } = useQuery<PromptTemplate[]>({
    queryKey: ["/api/prompt-templates"],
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

  const handleFeedbackSubmit = () => {
    if (!feedback.trim()) {
      const actionName = actionType === "improve-report" ? "feedback" : "instructions";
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

    if (actionType === "improve-report") {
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
    <Card className="w-full">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center">
            <MessageSquare className="mr-2 h-4 w-4 text-purple-600" />
            <h3 className="text-base font-medium text-gray-900">AI Feedback</h3>
          </div>
          
          <Select value={actionType} onValueChange={(value: "improve-report" | "modify-prompt") => setActionType(value)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="improve-report">
                <div className="flex items-center">
                  <MessageSquare className="mr-2 h-3 w-3" />
                  Improve Report
                </div>
              </SelectItem>
              <SelectItem value="modify-prompt">
                <div className="flex items-center">
                  <FileText className="mr-2 h-3 w-3" />
                  Modify Prompt
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-3">
          <Textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder={
              actionType === "improve-report" 
                ? "Tell AI how to improve: make it more concise, add technical details, change tone..."
                : "Tell AI how to modify prompt: add more structure, change style, include specific fields..."
            }
            className="text-sm h-16 resize-none"
            disabled={actionType === "improve-report" && !reportContent}
          />
          
          <div className="flex justify-end">
            <Button
              onClick={handleFeedbackSubmit}
              disabled={
                (feedbackMutation.isPending || promptModifyMutation.isPending) || 
                !feedback.trim() || 
                (actionType === "improve-report" && !reportContent)
              }
              className="bg-purple-600 hover:bg-purple-700"
              size="sm"
            >
              {(feedbackMutation.isPending || promptModifyMutation.isPending) ? (
                <Send className="mr-1 h-3 w-3 animate-pulse" />
              ) : (
                <Send className="mr-1 h-3 w-3" />
              )}
              {actionType === "improve-report" ? "Improve Report" : "Modify Prompt"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}