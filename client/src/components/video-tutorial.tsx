import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { X } from "lucide-react";
import doctorImage from "@assets/image_1750232064874.png";

interface VideoTutorialProps {
  isVisible: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

export default function VideoTutorial({ isVisible, onComplete, onSkip }: VideoTutorialProps) {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-[800px] max-w-[90vw] shadow-2xl">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-slate-800">UltraNeuron 使用介紹</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={onSkip}
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          {/* Video Container */}
          <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg p-8 mb-6">
            <div className="text-center space-y-6">
              {/* Professional Medical Image */}
              <div className="w-full max-w-md mx-auto rounded-lg overflow-hidden shadow-lg">
                <img 
                  src={doctorImage}
                  alt="醫師使用 UltraNeuron 語音錄音系統進行醫療報告生成"
                  className="w-full h-auto object-cover"
                />
              </div>
              
              <h3 className="text-xl font-semibold text-slate-800">UltraNeuron AI 醫療語音轉譯系統</h3>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                專為醫療專業人員設計的智能語音轉譯系統，讓您輕鬆完成醫療報告撰寫
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <div className="flex items-center mb-2">
                    <span className="bg-blue-100 text-blue-800 text-sm font-medium px-2 py-1 rounded">步驟1</span>
                  </div>
                  <h4 className="font-medium text-slate-800 mb-1">選擇報告模板</h4>
                  <p className="text-sm text-slate-600">選擇或建立適合的報告模板，也可使用「自動選擇」</p>
                </div>
                
                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <div className="flex items-center mb-2">
                    <span className="bg-green-100 text-green-800 text-sm font-medium px-2 py-1 rounded">步驟2</span>
                  </div>
                  <h4 className="font-medium text-slate-800 mb-1">語音輸入</h4>
                  <p className="text-sm text-slate-600">按下錄音按鈕進行語音輸入，支援中英文混合</p>
                </div>
                
                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <div className="flex items-center mb-2">
                    <span className="bg-purple-100 text-purple-800 text-sm font-medium px-2 py-1 rounded">步驟3</span>
                  </div>
                  <h4 className="font-medium text-slate-800 mb-1">文字輸入選項</h4>
                  <p className="text-sm text-slate-600">或者手動輸入關鍵字，由AI完成報告生成</p>
                </div>
                
                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <div className="flex items-center mb-2">
                    <span className="bg-orange-100 text-orange-800 text-sm font-medium px-2 py-1 rounded">步驟4</span>
                  </div>
                  <h4 className="font-medium text-slate-800 mb-1">報告生成</h4>
                  <p className="text-sm text-slate-600">AI自動生成專業報告並複製到剪貼簿，可直接貼上</p>
                </div>
              </div>
              
              <div className="bg-blue-50 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 mb-2">✨ 特色功能</h4>
                <div className="text-sm text-blue-700 space-y-1">
                  <p>• 手機QR碼錄音：掃描右上角QR碼，用手機直接錄音</p>
                  <p>• 智能模板匹配：AI自動選擇最適合的報告模板</p>
                  <p>• 自動剪貼簿複製：報告生成後自動複製，方便貼上使用</p>
                  <p>• 多語言支援：支援純中文、純英文或中英文混合輸入</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex gap-3 justify-end">
            <Button
              variant="outline"
              onClick={() => {
                localStorage.setItem('hideTutorial', 'true');
                onSkip();
              }}
              className="text-slate-600"
            >
              不再顯示
            </Button>
            <Button
              onClick={onComplete}
              className="bg-blue-600 hover:bg-blue-700"
            >
              開始使用
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}