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
          <MessageSquare className="mr-2 h-4 w-4 text-purple-600" />
          <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">AI Feedback</h3>
        </div>
        
        <div className="space-y-3">
          <Textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Tell AI how to improve or modify..."
            className="text-sm h-16 resize-none"
          />
          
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
              Modify Prompt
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
                <MessageSquare className="mr-1 h-3 w-3 animate-pulse" />
              ) : (
                <MessageSquare className="mr-1 h-3 w-3" />
              )}
              Improve Report
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}