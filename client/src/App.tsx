import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import DictationPage from "@/pages/dictation";
import MobileDictationPage from "@/pages/mobile-dictation";
import LandingPage from "@/pages/landing";
import AdminPage from "@/pages/admin";
import RegisterPage from "@/pages/register";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {/* Admin route - accessible without authentication */}
      <Route path="/admin" component={AdminPage} />
      
      {/* Register route - accessible without authentication */}
      <Route path="/register" component={RegisterPage} />
      
      {/* Mobile route - accessible without authentication */}
      <Route path="/mobile" component={MobileDictationPage} />
      
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={LandingPage} />
      ) : (
        <Route path="/" component={DictationPage} />
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
