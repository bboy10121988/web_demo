import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { X, ChevronRight, ChevronLeft } from "lucide-react";

interface TutorialStep {
  id: string;
  title: string;
  description: string;
  targetSelector?: string;
  position: "center" | "top" | "bottom" | "left" | "right";
  showArrow?: boolean;
}

const tutorialSteps: TutorialStep[] = [
  {
    id: "welcome",
    title: "歡迎使用 UltraNeuron AI",
    description: "AI驅動的醫療語音轉譯系統，讓我們用30秒帶您了解主要功能",
    position: "center"
  },
  {
    id: "template-selection",
    title: "步驟1：選擇報告模板",
    description: "選擇報告模板，或使用『自動選擇』",
    targetSelector: "[data-tutorial='template-section']",
    position: "bottom",
    showArrow: true
  },
  {
    id: "audio-recording", 
    title: "步驟2：電腦錄音",
    description: "點擊錄音開始語音輸入，支援中英文混合",
    targetSelector: "[data-tutorial='audio-section']",
    position: "bottom",
    showArrow: true
  },
  {
    id: "mobile-recording",
    title: "手機錄音功能",
    description: "掃描QR碼用手機錄音，更加便利",
    targetSelector: "[data-tutorial='qr-code']",
    position: "left",
    showArrow: true
  },
  {
    id: "transcription",
    title: "步驟3：轉譯確認",
    description: "語音自動轉為文字，可編輯修正",
    targetSelector: "[data-tutorial='transcription-section']",
    position: "top",
    showArrow: true
  },
  {
    id: "text-input-alternative",
    title: "或者手動輸入關鍵字",
    description: "你也可以手動輸入關鍵字，由AI完成報告生成",
    targetSelector: "[data-tutorial='text-input-section']",
    position: "top",
    showArrow: true
  },
  {
    id: "report-generation",
    title: "步驟4：報告生成",
    description: "AI自動生成專業報告，已複製到剪貼簿",
    targetSelector: "[data-tutorial='report-section']",
    position: "top",
    showArrow: true
  },
  {
    id: "advanced-features",
    title: "進階功能",
    description: "可建立自訂模板和管理縮寫詞",
    targetSelector: "[data-tutorial='management-section']",
    position: "top",
    showArrow: true
  },
  {
    id: "completion",
    title: "教學完成！",
    description: "開始使用 UltraNeuron 提升您的工作效率",
    position: "center"
  }
];

interface TutorialOverlayProps {
  isVisible: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

export default function TutorialOverlay({ isVisible, onComplete, onSkip }: TutorialOverlayProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetElement, setTargetElement] = useState<HTMLElement | null>(null);
  const [isStepTransitioning, setIsStepTransitioning] = useState(false);

  const step = tutorialSteps[currentStep];

  useEffect(() => {
    if (!isVisible) return;

    const findElement = () => {
      if (step?.targetSelector) {
        const element = document.querySelector(step.targetSelector) as HTMLElement;
        setTargetElement(element);
        
        // Scroll element into view with proper centering
        if (element) {
          setTimeout(() => {
            element.scrollIntoView({ 
              behavior: "smooth", 
              block: "center",
              inline: "center"
            });
            
            // Additional scroll adjustment to ensure centering
            setTimeout(() => {
              const rect = element.getBoundingClientRect();
              const viewportHeight = window.innerHeight;
              const elementCenter = rect.top + rect.height / 2;
              const viewportCenter = viewportHeight / 2;
              const scrollOffset = elementCenter - viewportCenter;
              
              if (Math.abs(scrollOffset) > 50) {
                window.scrollBy({
                  top: scrollOffset,
                  behavior: "smooth"
                });
              }
              
              // Force re-calculate tooltip position after scroll
              setTimeout(() => {
                if (step?.targetSelector) {
                  setTargetElement(document.querySelector(step.targetSelector) as HTMLElement);
                }
              }, 200);
            }, 300);
          }, 200);
        }
      } else {
        setTargetElement(null);
      }
    };

    // Reset transition state and find element
    setIsStepTransitioning(false);
    findElement();
    const timeout = setTimeout(findElement, 500);
    
    return () => clearTimeout(timeout);
  }, [currentStep, isVisible, step?.targetSelector]);

  const nextStep = () => {
    if (isStepTransitioning) return;
    
    setIsStepTransitioning(true);
    
    if (currentStep < tutorialSteps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  const prevStep = () => {
    if (isStepTransitioning) return;
    
    setIsStepTransitioning(true);
    
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const getTooltipPosition = () => {
    if (!targetElement) {
      return { 
        position: "fixed" as const,
        top: "50%", 
        left: "50%", 
        transform: "translate(-50%, -50%)",
        zIndex: 9999
      };
    }

    const rect = targetElement.getBoundingClientRect();
    const tooltipOffset = 20;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Calculate tooltip dimensions (estimated)
    const tooltipWidth = 320; // w-80 = 320px
    const tooltipHeight = 200; // estimated height

    console.log('Tooltip positioning:', {
      rect,
      step: step.position,
      viewportWidth,
      viewportHeight
    });

    let position: any = {
      position: "fixed" as const,
      zIndex: 9999
    };

    switch (step.position) {
      case "top":
        position.top = Math.max(20, rect.top - tooltipOffset);
        position.left = Math.min(
          Math.max(20, rect.left + rect.width / 2 - tooltipWidth / 2),
          viewportWidth - tooltipWidth - 20
        );
        position.transform = "translateY(-100%)";
        break;
      case "bottom":
        position.top = Math.min(
          rect.bottom + tooltipOffset,
          viewportHeight - tooltipHeight - 20
        );
        position.left = Math.min(
          Math.max(20, rect.left + rect.width / 2 - tooltipWidth / 2),
          viewportWidth - tooltipWidth - 20
        );
        break;
      case "left":
        position.top = Math.min(
          Math.max(20, rect.top + rect.height / 2 - tooltipHeight / 2),
          viewportHeight - tooltipHeight - 20
        );
        position.left = Math.max(20, rect.left - tooltipOffset);
        position.transform = "translateX(-100%)";
        break;
      case "right":
        // For right position, place tooltip to the right of the element
        position.top = Math.min(
          Math.max(20, rect.top + rect.height / 2 - tooltipHeight / 2),
          viewportHeight - tooltipHeight - 20
        );
        position.left = rect.right + tooltipOffset;
        // If there's not enough space on the right, position it on the left
        if (position.left + tooltipWidth > viewportWidth - 20) {
          position.left = rect.left - tooltipOffset;
          position.transform = "translateX(-100%)";
        }
        break;
      case "center":
      default:
        position.top = "50%";
        position.left = "50%";
        position.transform = "translate(-50%, -50%)";
        break;
    }

    console.log('Final position:', position);
    return position;
  };

  const getSpotlightStyle = () => {
    if (!targetElement) return {};

    const rect = targetElement.getBoundingClientRect();
    const padding = 10;

    return {
      clipPath: `polygon(
        0% 0%, 
        0% 100%, 
        ${rect.left - padding}px 100%, 
        ${rect.left - padding}px ${rect.top - padding}px, 
        ${rect.right + padding}px ${rect.top - padding}px, 
        ${rect.right + padding}px ${rect.bottom + padding}px, 
        ${rect.left - padding}px ${rect.bottom + padding}px, 
        ${rect.left - padding}px 100%, 
        100% 100%, 
        100% 0%
      )`
    };
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop with spotlight effect */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-60 transition-all duration-500"
        style={targetElement ? getSpotlightStyle() : {}}
      />
      
      {/* Highlight ring for target element */}
      {targetElement && (
        <div
          className="absolute border-4 border-blue-500 rounded-lg pointer-events-none transition-all duration-500"
          style={{
            top: targetElement.getBoundingClientRect().top - 8,
            left: targetElement.getBoundingClientRect().left - 8,
            width: targetElement.getBoundingClientRect().width + 16,
            height: targetElement.getBoundingClientRect().height + 16,
            boxShadow: "0 0 20px rgba(59, 130, 246, 0.5)"
          }}
        />
      )}

      {/* Tutorial tooltip */}
      <div
        className="transition-all duration-500"
        style={getTooltipPosition()}
      >
        <Card className="w-80 shadow-2xl border-2 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-800">{step.title}</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={onSkip}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            <p className="text-gray-700 mb-6 leading-relaxed">
              {step.description}
            </p>
            
            {/* Progress indicator */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex space-x-1">
                {tutorialSteps.map((_, index) => (
                  <div
                    key={index}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      index === currentStep ? "bg-blue-500" : 
                      index < currentStep ? "bg-blue-300" : "bg-gray-300"
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm text-gray-500">
                {currentStep + 1} / {tutorialSteps.length}
              </span>
            </div>
            
            {/* Navigation buttons */}
            <div className="flex justify-between">
              <Button
                variant="outline"
                onClick={prevStep}
                disabled={currentStep === 0 || isStepTransitioning}
                className="flex items-center"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                上一步
              </Button>
              
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  onClick={onSkip}
                  disabled={isStepTransitioning}
                  className="text-gray-600"
                >
                  跳過教學
                </Button>
                <Button
                  onClick={nextStep}
                  disabled={isStepTransitioning}
                  className="bg-blue-600 hover:bg-blue-700 text-white flex items-center disabled:opacity-50"
                >
                  {currentStep === tutorialSteps.length - 1 ? "完成" : "下一步"}
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Arrow indicator */}
      {step.showArrow && targetElement && (
        <div
          className="absolute pointer-events-none z-10"
          style={{
            top: targetElement.getBoundingClientRect().top + targetElement.getBoundingClientRect().height / 2,
            left: targetElement.getBoundingClientRect().left + targetElement.getBoundingClientRect().width / 2,
            transform: "translate(-50%, -50%)"
          }}
        >
          <div className="w-4 h-4 bg-blue-500 rotate-45 animate-pulse"></div>
        </div>
      )}
    </div>
  );
}