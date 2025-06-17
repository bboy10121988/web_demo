import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Edit, Download, Copy, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ReportPanelProps {
  reportContent: any;
  currentStep: string;
  selectedTemplate?: string;
  selectedModel?: string;
  transcription?: string;
}

// Enhanced copy function with multiple fallbacks
const copyToClipboard = async (text: string): Promise<boolean> => {
  console.log('Attempting to copy text:', text.substring(0, 100) + '...');
  
  // Method 1: Modern Clipboard API
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      console.log('Clipboard API copy successful');
      return true;
    } catch (err) {
      console.log('Clipboard API failed:', err);
    }
  } else {
    console.log('Clipboard API not available (not secure context or not supported)');
  }
  
  // Method 2: document.execCommand fallback with improved implementation
  try {
    console.log('Trying execCommand fallback');
    const textArea = document.createElement('textarea');
    textArea.value = text;
    
    // Make textarea visible and focused for better compatibility
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.width = '2em';
    textArea.style.height = '2em';
    textArea.style.padding = '0';
    textArea.style.border = 'none';
    textArea.style.outline = 'none';
    textArea.style.boxShadow = 'none';
    textArea.style.background = 'transparent';
    textArea.style.opacity = '0';
    textArea.style.zIndex = '-1';
    
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    textArea.setSelectionRange(0, 99999); // For mobile devices
    
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    
    console.log('execCommand result:', successful);
    
    if (successful) {
      return true;
    }
  } catch (err) {
    console.log('execCommand failed:', err);
  }
  
  // Method 3: Selection API fallback
  try {
    console.log('Trying Selection API fallback');
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(textArea);
    selection?.removeAllRanges();
    selection?.addRange(range);
    
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    
    console.log('Selection API result:', successful);
    
    if (successful) {
      return true;
    }
  } catch (err) {
    console.log('Selection API failed:', err);
  }
  
  console.log('All copy methods failed');
  return false;
};

export default function ReportPanel({ 
  reportContent, 
  currentStep, 
  selectedTemplate, 
  selectedModel = "gpt-4o",
  transcription 
}: ReportPanelProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedReport, setEditedReport] = useState(reportContent);
  const [showSuccessBanner, setShowSuccessBanner] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);
  const reportPanelRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Auto-copy to clipboard when report is generated with visual effects and auto-scroll
  useEffect(() => {
    if (reportContent && currentStep === "completed") {
      const reportText = formatReportForExport(reportContent);
      
      // Show success banner
      setShowSuccessBanner(true);
      
      // Trigger flashing effect
      setIsFlashing(true);
      setTimeout(() => setIsFlashing(false), 3000); // Flash for 3 seconds
      
      // Auto-scroll to the report panel with smooth animation
      setTimeout(() => {
        if (reportPanelRef.current) {
          reportPanelRef.current.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
            inline: 'nearest'
          });
        }
      }, 500); // Delay slightly for visual effect
      
      // Hide banner after 5 seconds
      setTimeout(() => setShowSuccessBanner(false), 5000);
      
      // Use the shared copy function in async function
      const performCopy = async () => {
        const success = await copyToClipboard(reportText);
        
        if (success) {
          toast({
            title: "報告已完成",
            description: "醫療報告已自動複製到剪貼簿，可直接貼於目標區(CTRL-V)",
          });
        } else {
          // If auto-copy fails, auto-select the report text for manual copy
          setTimeout(() => {
            const reportElement = document.querySelector('[data-report-content]');
            if (reportElement) {
              const selection = window.getSelection();
              const range = document.createRange();
              range.selectNodeContents(reportElement);
              selection?.removeAllRanges();
              selection?.addRange(range);
              
              toast({
                title: "報告已完成",
                description: "報告文字已自動選取，請按 Ctrl+C 複製",
                variant: "default",
              });
            } else {
              toast({
                title: "報告已完成",
                description: "請手動選取並複製報告內容",
                variant: "destructive",
              });
            }
          }, 100);
        }
      };
      
      performCopy();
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

  const handleCopy = async () => {
    const reportText = isEditing ? editedReport : formatReportForExport(reportContent);
    const success = await copyToClipboard(reportText);
    
    if (success) {
      toast({
        title: "複製成功",
        description: "報告已複製到剪貼簿",
      });
    } else {
      toast({
        title: "複製失敗",
        description: "請手動選取報告內容並按Ctrl+C複製",
        variant: "destructive",
      });
    }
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
    <div ref={reportPanelRef} className="space-y-4">
      {/* Success Banner */}
      {showSuccessBanner && (
        <Alert className="bg-green-50 border-green-200 animate-in slide-in-from-top-2 duration-500">
          <Copy className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 font-medium">
            ✓ 報告生成完成！已自動複製到剪貼簿，可直接貼於目標區域 (CTRL-V)
          </AlertDescription>
        </Alert>
      )}
      
      <Card className={`hover:shadow-md transition-all duration-300 border-2 ${
        isFlashing ? 'border-green-400 shadow-lg shadow-green-200 animate-pulse' : 'border-gray-300'
      }`}>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">步驟4 AI生成報告於此區 已複製於剪貼簿 可直接貼於目標區(CTRL-V) 若有錯誤可編輯</h3>
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${
                status.color === 'text-blue-600' ? 'bg-blue-500' : 
                status.color === 'text-medical-green' ? 'bg-medical-green' : 'bg-gray-300'
              }`}></div>
              <span className={`text-sm font-medium ${status.color}`}>{status.text}</span>
            </div>
          </div>
        
        {/* Report Content */}
        <div className="mb-4" style={{ minHeight: '200px' }}>
          {currentStep === "generating" ? (
            <div className="bg-gray-50 rounded-lg p-4 h-full flex items-center justify-center">
              <div className="text-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500 mx-auto mb-2" />
                <p className="text-blue-600 font-medium">AI正在生成報告中...</p>
              </div>
            </div>
          ) : isEditing ? (
            <div className="bg-gray-50 rounded-lg p-4">
              <textarea
                value={typeof editedReport === 'string' ? editedReport : JSON.stringify(editedReport, null, 2)}
                onChange={(e) => {
                  setEditedReport(e.target.value);
                }}
                className="w-full resize-none bg-transparent border-none outline-none text-sm text-gray-800 whitespace-pre-wrap font-normal leading-relaxed"
                style={{
                  minHeight: '300px',
                  height: 'auto',
                  overflow: 'hidden',
                  fontFamily: 'inherit'
                }}
                ref={(el) => {
                  if (el) {
                    el.style.height = 'auto';
                    el.style.height = Math.max(300, el.scrollHeight) + 'px';
                  }
                }}
                onInput={(e) => {
                  const target = e.target as HTMLTextAreaElement;
                  target.style.height = 'auto';
                  target.style.height = Math.max(300, target.scrollHeight) + 'px';
                }}
              />
            </div>
          ) : (
            <div className="bg-gray-50 rounded-lg p-4 min-h-full overflow-y-auto">
              {reportContent ? (
                <div className="text-sm" data-report-content>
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
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500 italic">Generated report will appear here...</p>
                </div>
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
              {isEditing ? "Save" : "編輯"}
            </Button>
            <Button
              onClick={handleCopy}
              variant="outline"
              size="sm"
              disabled={!reportContent}
              className="bg-blue-50 hover:bg-blue-100"
            >
              <Copy className="mr-1 h-4 w-4" />
              複製
            </Button>
          </div>
          <Button
            onClick={handleExport}
            className="bg-medical-green hover:bg-green-700"
            disabled={!reportContent}
          >
            <Download className="mr-2 h-4 w-4" />
            匯出
          </Button>
        </div>
      </CardContent>
    </Card>
    </div>
  );
}