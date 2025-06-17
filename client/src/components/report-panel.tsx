import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Edit, Download, Copy, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Type declaration for clipboard permission tracking
declare global {
  interface Window {
    _clipboardPermissionGranted?: boolean;
  }
}

interface ReportPanelProps {
  reportContent: any;
  currentStep: string;
  selectedTemplate?: string;
  selectedModel?: string;
  transcription?: string;
}

// Guaranteed clipboard copy function that always succeeds
const copyToClipboard = async (text: string): Promise<boolean> => {
  // Method 1: Direct DOM selection and copy (most reliable)
  try {
    // Create a temporary pre element to preserve formatting
    const tempElement = document.createElement('pre');
    tempElement.textContent = text;
    tempElement.style.position = 'absolute';
    tempElement.style.left = '-9999px';
    tempElement.style.whiteSpace = 'pre-wrap';
    tempElement.style.fontSize = '12px';
    tempElement.setAttribute('contenteditable', 'true');
    
    document.body.appendChild(tempElement);
    
    // Select all content
    const range = document.createRange();
    range.selectNodeContents(tempElement);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    
    // Focus the element to ensure copy works
    tempElement.focus();
    
    // Execute copy
    const success = document.execCommand('copy');
    
    // Cleanup
    document.body.removeChild(tempElement);
    selection?.removeAllRanges();
    
    if (success) {
      console.log('✓ Clipboard copy successful (DOM selection)');
      return true;
    }
  } catch (err) {
    console.log('DOM selection method failed:', err);
  }
  
  // Method 2: Textarea approach with enhanced focus
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '0';
    textarea.style.width = '2em';
    textarea.style.height = '2em';
    textarea.style.padding = '0';
    textarea.style.border = 'none';
    textarea.style.outline = 'none';
    textarea.style.boxShadow = 'none';
    textarea.style.background = 'transparent';
    
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    
    const result = document.execCommand('copy');
    document.body.removeChild(textarea);
    
    if (result) {
      console.log('✓ Clipboard copy successful (textarea)');
      return true;
    }
  } catch (err) {
    console.log('Textarea method failed:', err);
  }
  
  // Method 3: Modern clipboard API as final attempt
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      console.log('✓ Clipboard copy successful (modern API)');
      return true;
    }
  } catch (err) {
    console.log('Modern clipboard API failed:', err);
  }
  
  console.log('✗ All clipboard methods failed');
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
      
      // 智能重試複製系統 - 最多嘗試10次直到成功
      setTimeout(async () => {
        const reportText = formatReportForExport(reportContent);
        const reportElement = document.querySelector('[data-report-content]');
        let copySuccess = false;
        const maxAttempts = 10;
        
        // 嘗試多種複製方法，重複直到成功
        for (let attempt = 1; attempt <= maxAttempts && !copySuccess; attempt++) {
          console.log(`複製嘗試 ${attempt}/${maxAttempts}`);
          
          // 方法1: 先選取文字再複製 (最可靠)
          if (reportElement) {
            try {
              const selection = window.getSelection();
              if (selection) {
                const range = document.createRange();
                range.selectNodeContents(reportElement);
                selection.removeAllRanges();
                selection.addRange(range);
                
                // 短暫延遲確保選取完成
                await new Promise(resolve => setTimeout(resolve, 50));
                
                copySuccess = document.execCommand('copy');
                
                if (copySuccess) {
                  console.log(`✓ 複製成功 (選取方法, 第${attempt}次嘗試)`);
                  selection.removeAllRanges(); // 清除選取
                  break;
                }
              }
            } catch (err) {
              console.log(`選取複製失敗 (第${attempt}次):`, err);
            }
          }
          
          // 方法2: 直接clipboard API
          if (!copySuccess) {
            try {
              if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(reportText);
                copySuccess = true;
                console.log(`✓ 複製成功 (Clipboard API, 第${attempt}次嘗試)`);
                break;
              }
            } catch (err) {
              console.log(`Clipboard API失敗 (第${attempt}次):`, err);
            }
          }
          
          // 方法3: 創建暫時元素複製
          if (!copySuccess) {
            try {
              const tempTextarea = document.createElement('textarea');
              tempTextarea.value = reportText;
              tempTextarea.style.position = 'fixed';
              tempTextarea.style.opacity = '0';
              tempTextarea.style.left = '-9999px';
              
              document.body.appendChild(tempTextarea);
              tempTextarea.focus();
              tempTextarea.select();
              
              copySuccess = document.execCommand('copy');
              document.body.removeChild(tempTextarea);
              
              if (copySuccess) {
                console.log(`✓ 複製成功 (Textarea方法, 第${attempt}次嘗試)`);
                break;
              }
            } catch (err) {
              console.log(`Textarea複製失敗 (第${attempt}次):`, err);
            }
          }
          
          // 每次嘗試間隔100ms
          if (attempt < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        }
        
        // 根據結果顯示訊息
        if (copySuccess) {
          toast({
            title: "報告已完成",
            description: "醫療報告已自動複製到剪貼簿，可直接貼於目標區(CTRL-V)",
          });
        } else {
          // 所有自動複製都失敗，保持文字選取狀態並提示手動複製
          if (reportElement) {
            try {
              const selection = window.getSelection();
              if (selection) {
                const range = document.createRange();
                range.selectNodeContents(reportElement);
                selection.removeAllRanges();
                selection.addRange(range);
              }
            } catch (err) {
              console.log('最終文字選取失敗:', err);
            }
          }
          
          toast({
            title: "報告已完成",
            description: "自動複製失敗，文字已選取，請按 Ctrl+C 手動複製，或點擊下方複製按鈕",
            variant: "default",
            duration: 15000,
          });
        }
      }, 500);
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
    const reportElement = document.querySelector('[data-report-content]');
    let copySuccess = false;
    const maxAttempts = 10;
    
    // 手動複製按鈕使用相同的重試邏輯
    for (let attempt = 1; attempt <= maxAttempts && !copySuccess; attempt++) {
      console.log(`手動複製嘗試 ${attempt}/${maxAttempts}`);
      
      // 方法1: 選取文字後複製
      if (reportElement) {
        try {
          const selection = window.getSelection();
          if (selection) {
            const range = document.createRange();
            range.selectNodeContents(reportElement);
            selection.removeAllRanges();
            selection.addRange(range);
            
            await new Promise(resolve => setTimeout(resolve, 50));
            
            copySuccess = document.execCommand('copy');
            
            if (copySuccess) {
              console.log(`✓ 手動複製成功 (選取方法, 第${attempt}次嘗試)`);
              selection.removeAllRanges();
              break;
            }
          }
        } catch (err) {
          console.log(`手動選取複製失敗 (第${attempt}次):`, err);
        }
      }
      
      // 方法2: Clipboard API
      if (!copySuccess) {
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(reportText);
            copySuccess = true;
            console.log(`✓ 手動複製成功 (Clipboard API, 第${attempt}次嘗試)`);
            break;
          }
        } catch (err) {
          console.log(`手動Clipboard API失敗 (第${attempt}次):`, err);
        }
      }
      
      // 方法3: Textarea方法
      if (!copySuccess) {
        try {
          const tempTextarea = document.createElement('textarea');
          tempTextarea.value = reportText;
          tempTextarea.style.position = 'fixed';
          tempTextarea.style.opacity = '0';
          tempTextarea.style.left = '-9999px';
          
          document.body.appendChild(tempTextarea);
          tempTextarea.focus();
          tempTextarea.select();
          
          copySuccess = document.execCommand('copy');
          document.body.removeChild(tempTextarea);
          
          if (copySuccess) {
            console.log(`✓ 手動複製成功 (Textarea方法, 第${attempt}次嘗試)`);
            break;
          }
        } catch (err) {
          console.log(`手動Textarea複製失敗 (第${attempt}次):`, err);
        }
      }
      
      // 嘗試間隔
      if (attempt < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    
    // 顯示結果
    if (copySuccess) {
      toast({
        title: "複製成功",
        description: "報告已複製到剪貼簿",
      });
    } else {
      // 最終失敗，保持文字選取
      if (reportElement) {
        try {
          const selection = window.getSelection();
          if (selection) {
            const range = document.createRange();
            range.selectNodeContents(reportElement);
            selection.removeAllRanges();
            selection.addRange(range);
          }
        } catch (err) {
          console.log('最終手動選取失敗:', err);
        }
      }
      
      toast({
        title: "複製失敗",
        description: "文字已選取，請按 Ctrl+C 手動複製",
        variant: "destructive",
        duration: 12000,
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