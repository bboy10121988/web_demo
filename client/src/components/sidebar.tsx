import { Link, useLocation } from "wouter";
import { Stethoscope, MicOff, FileText, Settings, Shield } from "lucide-react";

export default function Sidebar() {
  const [location] = useLocation();

  const navigation = [
    { name: "New Dictation", href: "/", icon: MicOff, current: location === "/" },
    { name: "Recent Reports", href: "/reports", icon: FileText, current: location === "/reports" },
    { name: "Prompt Templates", href: "/templates", icon: Settings, current: location === "/templates" },
    { name: "Privacy Settings", href: "/privacy", icon: Shield, current: location === "/privacy" },
  ];

  return (
    <div className="w-64 bg-white shadow-lg border-r border-gray-200 flex flex-col">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-medical-blue rounded-lg flex items-center justify-center">
            <Stethoscope className="text-white h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">MedScribe</h1>
            <p className="text-sm text-gray-500">Medical Dictation</p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
                    item.current
                      ? "bg-medical-blue text-white"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="font-medium">{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <div className="w-8 h-8 bg-medical-blue rounded-full flex items-center justify-center">
            <span className="text-white text-sm font-medium">DC</span>
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">Dr. Sarah Chen</p>
            <p className="text-xs text-gray-500">Radiologist</p>
          </div>
        </div>
      </div>
    </div>
  );
}
