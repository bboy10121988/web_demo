import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import brainIcon from "@assets/image_1750157053064.png";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast({
        title: "請填寫所有欄位",
        description: "電子郵件和密碼都是必填項目",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      if (response.ok) {
        toast({
          title: "帳號創立成功",
          description: "歡迎使用 UltraNeuron！正在為您導向工作頁面...",
          variant: "default",
        });
        
        // 延遲導向到工作頁面
        setTimeout(() => {
          window.location.href = "/";
        }, 2000);
      } else {
        const error = await response.json();
        toast({
          title: "註冊失敗",
          description: error.message || "請稍後再試",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "註冊失敗",
        description: "連線錯誤，請稍後再試",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Brand Showcase */}
      <div className="flex-1 bg-gradient-to-br from-blue-500 via-purple-600 to-indigo-700 flex flex-col justify-center items-center text-white p-12 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-black/10"></div>
        
        {/* Content */}
        <div className="relative z-10 text-center">
          {/* Brain Icon */}
          <div className="mb-8">
            <img 
              src={brainIcon} 
              alt="UltraNeuron" 
              className="w-24 h-24 mx-auto"
            />
          </div>
          
          {/* Title */}
          <h1 className="text-5xl font-bold mb-4 tracking-tight">
            UltraNeuron
          </h1>
        </div>
      </div>

      {/* Right Panel - Registration Form */}
      <div className="flex-1 bg-white flex flex-col justify-center items-center p-12">
        <div className="w-full max-w-md space-y-8">
          {/* Registration Form */}
          <form onSubmit={handleRegister} className="space-y-6">
            {/* Title */}
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">建立新帳號</h2>
              <p className="text-gray-600">歡迎加入 UltraNeuron</p>
            </div>

            {/* Email Input */}
            <div>
              <input
                type="email"
                placeholder="電子郵件"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-0 py-3 text-lg border-0 border-b-2 border-gray-300 bg-transparent focus:border-gray-900 focus:outline-none placeholder-gray-400"
                required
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
                required
              />
            </div>
            
            {/* Create Account Button */}
            <Button 
              type="submit"
              disabled={isLoading}
              className="w-full text-lg py-4 bg-gray-900 hover:bg-gray-800 text-white font-semibold rounded-lg shadow-lg transition-all duration-200 mt-8"
              size="lg"
            >
              {isLoading ? "建立中..." : "建立帳號"}
            </Button>
            
            {/* Back to Login */}
            <div className="text-center">
              <button 
                type="button"
                onClick={() => window.location.href = "/"}
                className="text-gray-600 hover:text-gray-900 font-medium underline text-sm"
              >
                回到登入頁
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}