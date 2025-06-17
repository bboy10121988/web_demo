import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import brainIcon from "@assets/image_1750157053064.png";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function LandingPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Check if it's admin login
      if (email === 'admin') {
        const response = await fetch("/api/admin/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        });

        if (response.ok) {
          window.location.href = "/admin";
        } else {
          const error = await response.json();
          toast({
            title: "登入失敗",
            description: error.message || "帳號或密碼錯誤",
            variant: "destructive",
          });
        }
      } else {
        // Regular user login
        const response = await fetch("/api/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        });

        if (response.ok) {
          window.location.href = "/";
        } else {
          const error = await response.json();
          toast({
            title: "登入失敗",
            description: error.message || "帳號或密碼錯誤",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      toast({
        title: "登入失敗",
        description: "連線錯誤，請稍後再試",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    // Temporary: Show message that Google login is being configured
    toast({
      title: "Google 登入設置中",
      description: "Google 登入功能正在配置中，請暫時使用電子郵件登入。",
      variant: "default",
    });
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
              <img 
                src={brainIcon} 
                alt="UltraNeuron Brain Icon" 
                className="w-12 h-12"
              />
            </div>
          </div>
          
          <h1 className="text-6xl font-bold mb-2 drop-shadow-sm leading-tight">
            UltraNeuron
          </h1>
          
          <p className="text-lg text-slate-200 leading-relaxed mb-8 max-w-md">
            專業醫療語音轉譯系統，透過 AI 技術自動化繁瑣的報告撰寫流程，大幅節省時間！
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


          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-6">
            {/* Email Input */}
            <div>
              <input
                type="text"
                placeholder="電子郵件"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-0 py-3 text-lg border-0 border-b-2 border-gray-300 bg-transparent focus:border-gray-900 focus:outline-none placeholder-gray-400"
              />
            </div>
            
            {/* Password Input */}
            <div>
              <input
                type="password"
                placeholder="密碼"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-0 py-3 text-lg border-0 border-b-2 border-gray-300 bg-transparent focus:border-gray-900 focus:outline-none placeholder-gray-400"
              />
            </div>
            
            {/* Login Button */}
            <Button 
              type="submit"
              disabled={isLoading}
              className="w-full text-lg py-4 bg-gray-900 hover:bg-gray-800 text-white font-semibold rounded-lg shadow-lg transition-all duration-200 mt-8"
              size="lg"
            >
              {isLoading ? "登入中..." : "Login Now"}
            </Button>
            
            {/* Google Login */}
            <Button 
              type="button"
              onClick={handleGoogleLogin}
              variant="outline"
              className="w-full text-lg py-4 border-2 border-gray-300 hover:border-gray-400 text-gray-700 font-semibold rounded-lg transition-all duration-200"
              size="lg"
            >
              使用 Google 帳號登入
            </Button>
            
            <div className="text-center">
              <span className="text-gray-500 text-sm">
                沒有帳號？{" "}
                <button 
                  type="button"
                  onClick={() => window.location.href = "/register"}
                  className="text-gray-900 hover:text-gray-700 font-medium underline"
                >
                  立即註冊
                </button>
              </span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}