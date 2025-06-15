import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Edit, RotateCcw, Download, Copy, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface ReportPanelProps {
  reportContent: any;
  currentStep: string;
  selectedTemplate?: number;
  selectedModel?: string;
  transcription?: string;
}

export default function ReportPanel({ 
  reportContent, 
  currentStep, 
  selectedTemplate, 
  selectedModel = "gpt-4o",
  transcription 
}: ReportPanelProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedReport, setEditedReport] = useState(reportContent);
  const { toast } = useToast();

  // AI recheck mutation
  const aiRecheckMutation = useMutation({
    mutationFn: async (editedContent: string) => {
      const response = await apiRequest("POST", "/api/ai-recheck", {
        reportContent: editedContent,
        templateId: selectedTemplate,
        model: selectedModel,
        originalTranscription: transcription
      });
      return response.json();
    },
    onSuccess: (data) => {
      setEditedReport(data.improvedReport);
      setIsEditing(false);
      
      // Auto-copy the improved report
      navigator.clipboard.writeText(data.improvedReport).then(() => {
        toast({
          title: "AI Recheck Complete",
          description: "Report improved and copied to clipboard.",
        });
      }).catch(() => {
        toast({
          title: "AI Recheck Complete",
          description: "Report improved. Please copy manually if needed.",
        });
      });
    },
    onError: (error) => {
      toast({
        title: "AI Recheck Failed",
        description: "Unable to improve report. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Auto-copy to clipboard when report is generated
  useEffect(() => {
    if (reportContent && currentStep === "completed") {
      const reportText = formatReportForExport(reportContent);
      navigator.clipboard.writeText(reportText).then(() => {
        toast({
          title: "Report Copied",
          description: "Medical report has been automatically copied to clipboard.",
        });
      }).catch(() => {
        // Fallback for older browsers
        console.log("Auto-copy failed, manual copy available");
      });
    }
  }, [reportContent, currentStep]);

  const handleEdit = () => {
    if (isEditing) {
      // Save edited report
      setIsEditing(false);
    } else {
      setEditedReport(typeof reportContent === 'string' ? reportContent : JSON.stringify(reportContent, null, 2));
      setIsEditing(true);
    }
  };

  const handleAiRecheck = () => {
    if (!selectedTemplate) {
      toast({
        title: "No Template Selected",
        description: "Please select a template to use AI recheck.",
        variant: "destructive",
      });
      return;
    }
    
    const contentToRecheck = isEditing ? editedReport : (typeof reportContent === 'string' ? reportContent : JSON.stringify(reportContent, null, 2));
    aiRecheckMutation.mutate(contentToRecheck);
  };

  const handleCopy = () => {
    const reportText = isEditing ? editedReport : formatReportForExport(reportContent);
    navigator.clipboard.writeText(reportText).then(() => {
      toast({
        title: "Report Copied",
        description: "Medical report copied to clipboard.",
      });
    }).catch(() => {
      toast({
        title: "Copy Failed",
        description: "Unable to copy to clipboard. Please copy manually.",
        variant: "destructive",
      });
    });
  };

  const handleExport = () => {
    // Simple export functionality - in a real app, this would generate a proper PDF
    const reportText = formatReportForExport(reportContent);
    const blob = new Blob([reportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'medical-report.txt';
    a.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: "Report Exported",
      description: "Medical report has been exported successfully.",
    });
  };

  const formatReportForExport = (report: any) => {
    if (!report) return "";
    
    // Handle both string (new format) and object (old format) reports
    if (typeof report === 'string') {
      return report; // Remove timestamp from export
    }
    
    // Legacy format handling (also without timestamp)
    return `MEDICAL REPORT

CLINICAL HISTORY:
${report.clinicalHistory || "N/A"}

TECHNIQUE:
${report.technique || "N/A"}

FINDINGS:
${report.findings || "N/A"}

IMPRESSION:
${report.impression || "N/A"}`;
  };

  const getStatus = () => {
    if (currentStep === "generating") return { text: "Generating", color: "text-blue-600" };
    if (reportContent) return { text: "Complete", color: "text-medical-green" };
    return { text: "Waiting", color: "text-gray-500" };
  };

  const status = getStatus();

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Generated Report</h3>
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${
              status.color === 'text-blue-600' ? 'bg-blue-500' : 
              status.color === 'text-medical-green' ? 'bg-medical-green' : 'bg-gray-300'
            }`}></div>
            <span className={`text-sm font-medium ${status.color}`}>{status.text}</span>
          </div>
        </div>
        
        {/* Report Content */}
        <div className="mb-4 h-64 overflow-y-auto">
          {currentStep === "generating" ? (
            <div className="bg-gray-50 rounded-lg p-4 h-full flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-medical-blue mx-auto mb-2"></div>
                <p className="text-gray-600">Generating medical report...</p>
              </div>
            </div>
          ) : isEditing ? (
            <Textarea
              value={typeof editedReport === 'string' ? editedReport : JSON.stringify(editedReport, null, 2)}
              onChange={(e) => {
                setEditedReport(e.target.value);
              }}
              className="h-full resize-none font-mono text-sm"
            />
          ) : (
            <div className="bg-gray-50 rounded-lg p-4 h-full">
              {reportContent ? (
                <div className="text-sm">
                  {typeof reportContent === 'string' ? (
                    <div className="text-gray-800 whitespace-pre-wrap font-normal leading-relaxed">{reportContent}</div>
                  ) : (
                    // Legacy structured format
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-bold text-gray-900 mb-2">CLINICAL HISTORY:</h4>
                        <p className="text-gray-800">{reportContent.clinicalHistory}</p>
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900 mb-2">TECHNIQUE:</h4>
                        <p className="text-gray-800">{reportContent.technique}</p>
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900 mb-2">FINDINGS:</h4>
                        <p className="text-gray-800">{reportContent.findings}</p>
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900 mb-2">IMPRESSION:</h4>
                        <p className="text-gray-800">{reportContent.impression}</p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-gray-500 italic">Generated report will appear here...</p>
              )}
            </div>
          )}
        </div>
        
        {/* Report Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button
              onClick={handleEdit}
              variant="outline"
              size="sm"
              disabled={!reportContent}
            >
              <Edit className="mr-1 h-4 w-4" />
              {isEditing ? "Save" : "Edit"}
            </Button>
            <Button
              onClick={handleCopy}
              variant="outline"
              size="sm"
              disabled={!reportContent}
              className="bg-blue-50 hover:bg-blue-100"
            >
              <Copy className="mr-1 h-4 w-4" />
              Copy
            </Button>
            <Button
              onClick={handleAiRecheck}
              variant="outline"
              size="sm"
              disabled={!reportContent || aiRecheckMutation.isPending}
              className="bg-purple-50 hover:bg-purple-100"
            >
              {aiRecheckMutation.isPending ? (
                <RefreshCw className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-1 h-4 w-4" />
              )}
              AI Recheck
            </Button>
          </div>
          <Button
            onClick={handleExport}
            className="bg-medical-green hover:bg-green-700"
            disabled={!reportContent}
          >
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
