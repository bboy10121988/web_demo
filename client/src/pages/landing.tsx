import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LandingPage() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Brand Showcase */}
      <div className="flex-1 bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 text-white flex flex-col justify-center items-center p-12 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 border border-white/20 rounded-lg transform rotate-12"></div>
          <div className="absolute top-40 left-40 w-48 h-48 border border-white/20 rounded-lg transform -rotate-6"></div>
          <div className="absolute bottom-40 right-20 w-56 h-56 border border-white/20 rounded-lg transform rotate-6"></div>
        </div>
        
        {/* Content */}
        <div className="relative z-10 text-center max-w-lg">
          {/* Icon */}
          <div className="mb-8">
            <div className="w-20 h-20 mx-auto bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <svg className="w-12 h-12 text-white" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                {/* Main brain outline - wavy cloud-like shape */}
                <path d="M16 28C12 24 12 18 16 14C20 10 26 8 32 12C36 8 42 10 46 14C52 18 52 24 48 28C50 32 48 38 44 40C48 42 48 48 44 50C40 54 34 54 32 52C30 54 24 54 20 50C16 48 16 42 20 40C16 38 14 32 16 28Z"/>
                
                {/* Internal brain folds */}
                <path d="M20 20C24 16 28 18 32 22"/>
                <path d="M32 22C36 18 40 16 44 20"/>
                <path d="M22 34C26 32 30 34 34 36"/>
                <path d="M38 36C42 34 46 32 50 34"/>
                
                {/* Neural network nodes */}
                <circle cx="24" cy="54" r="2.5"/>
                <circle cx="32" cy="58" r="2.5"/>
                <circle cx="40" cy="54" r="2.5"/>
                
                {/* Network connections */}
                <line x1="24" y1="54" x2="32" y2="58"/>
                <line x1="32" y1="58" x2="40" y2="54"/>
                <line x1="24" y1="54" x2="40" y2="54"/>
                
                {/* Neural branch extending from bottom right */}
                <path d="M40 54L44 58L48 56"/>
                <path d="M44 58L46 62"/>
              </svg>
            </div>
          </div>
          
          <h1 className="text-5xl font-bold mb-6 drop-shadow-sm">
            Hello<br />UltraNeuron!
            <span className="inline-block ml-2 text-4xl">👋</span>
          </h1>
          
          <p className="text-xl text-slate-200 leading-relaxed mb-8">
            專業醫療語音轉譯系統，透過 AI 技術自動化<br />
            繁瑣的報告撰寫流程，大幅節省時間！
          </p>
        </div>
        
        {/* Copyright */}
        <div className="absolute bottom-8 left-8 text-slate-400 text-sm">
          © 2025 UltraNeuron. All rights reserved.
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 bg-white flex flex-col justify-center items-center p-12">
        <div className="w-full max-w-md space-y-8">
          {/* Header */}
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">UltraNeuron</h2>
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Welcome Back!</h3>
            <p className="text-gray-600 mb-6">
              請登入以使用您的專屬模板和工作區
            </p>
          </div>

          {/* Features List */}
          <div className="space-y-4 mb-8">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center">
                <span className="text-slate-600 font-semibold">1</span>
              </div>
              <span className="text-gray-700">語音轉譯 - 支援中英文混合</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center">
                <span className="text-slate-600 font-semibold">2</span>
              </div>
              <span className="text-gray-700">AI智慧報告生成</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center">
                <span className="text-slate-600 font-semibold">3</span>
              </div>
              <span className="text-gray-700">個人專屬模板管理</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center">
                <span className="text-slate-600 font-semibold">4</span>
              </div>
              <span className="text-gray-700">手機遠端錄音連接</span>
            </div>
          </div>

          {/* Login Button */}
          <div className="space-y-4">
            <Button 
              onClick={handleLogin}
              className="w-full text-lg py-6 bg-gray-900 hover:bg-gray-800 text-white font-semibold rounded-lg shadow-lg transition-all duration-200"
              size="lg"
            >
              使用 Google 帳號登入
            </Button>
            
            <div className="text-center">
              <span className="text-gray-500 text-sm">
                沒有帳號？{" "}
                <button 
                  onClick={handleLogin}
                  className="text-gray-900 hover:text-gray-700 font-medium underline"
                >
                  立即註冊
                </button>
              </span>
            </div>
            
            <p className="text-xs text-gray-500 text-center">
              登入後您將擁有獨立的工作區和模板庫
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}