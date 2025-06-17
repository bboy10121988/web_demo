import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
          {/* Title */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Create Your
            </h1>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Account
            </h1>
          </div>

          {/* Registration Form */}
          <form onSubmit={handleRegister} className="space-y-6">
            {/* Email Input */}
            <div className="relative">
              <div className="absolute left-0 top-4 text-gray-400">
                <Mail size={20} />
              </div>
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-8 pr-4 py-4 text-lg border-0 border-b-2 border-gray-200 bg-transparent focus:border-blue-500 focus:outline-none placeholder-gray-400 transition-colors"
                required
              />
            </div>

            {/* Password Input */}
            <div className="relative">
              <div className="absolute left-0 top-4 text-gray-400">
                <Lock size={20} />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-8 pr-12 py-4 text-lg border-0 border-b-2 border-gray-200 bg-transparent focus:border-blue-500 focus:outline-none placeholder-gray-400 transition-colors"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-0 top-4 text-gray-400 hover:text-gray-600 transition-colors"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            {/* Create Account Button */}
            <div className="pt-4">
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full text-lg py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold rounded-xl shadow-lg transition-all duration-200 transform hover:scale-[1.02]"
                size="lg"
              >
                {isLoading ? "建立中..." : "Create Account"}
              </Button>
            </div>
          </form>

          {/* Back to Login */}
          <div className="text-center mt-6">
            <span className="text-gray-500 text-sm">
              已有帳號？{" "}
              <button 
                onClick={() => window.location.href = "/"}
                className="text-blue-600 hover:text-blue-700 font-medium underline"
              >
                立即登入
              </button>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}