import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Edit, Trash2, Wand2 } from "lucide-react";
import type { PromptTemplate, InsertPromptTemplate } from "@shared/schema";

export default function PromptManagement() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<PromptTemplate | null>(null);
  const { toast } = useToast();

  const { data: templates = [], isLoading, error } = useQuery<PromptTemplate[]>({
    queryKey: ["/api/prompt-templates"],
    retry: false
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertPromptTemplate) => {
      const response = await apiRequest("POST", "/api/prompt-templates", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/prompt-templates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/prompt-templates/active"] });
      setIsCreateOpen(false);
      toast({
        title: "Template Created",
        description: "Prompt template has been created successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Creation Failed",
        description: "Failed to create prompt template.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<PromptTemplate> }) => {
      const response = await apiRequest("PATCH", `/api/prompt-templates/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/prompt-templates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/prompt-templates/active"] });
      setEditingTemplate(null);
      toast({
        title: "Template Updated",
        description: "Prompt template has been updated successfully.",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/prompt-templates/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/prompt-templates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/prompt-templates/active"] });
      toast({
        title: "Template Deleted",
        description: "Prompt template has been deleted successfully.",
      });
    },
  });

  const handleCreate = (data: InsertPromptTemplate) => {
    createMutation.mutate(data);
  };

  const handleUpdate = (id: number, data: Partial<PromptTemplate>) => {
    updateMutation.mutate({ id, data });
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate(id);
  };



  if (isLoading) {
    return (
      <div className="mt-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 h-full">
      <Card className="hover:shadow-md transition-shadow border-2 border-gray-300 h-full">
        <CardContent className="p-6 h-full flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">模板列表管理區</h3>
            <div className="flex space-x-3">
              <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-lg">
                    <Wand2 className="mr-2 h-4 w-4" />
                    模板建立精靈
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>AI Prompt Wizard</DialogTitle>
                  </DialogHeader>
                  <PromptWizard onComplete={handleCreate} onClose={() => setIsWizardOpen(false)} />
                </DialogContent>
              </Dialog>
              <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-green-600 hover:bg-green-700 text-white font-semibold shadow-lg">
                    <Plus className="mr-2 h-4 w-4" />
                    手動新增模板
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Prompt Template</DialogTitle>
                  </DialogHeader>
                  <PromptForm onSubmit={handleCreate} />
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <div className="space-y-4 ml-6 flex-1 overflow-y-auto">
            {[...templates].sort((a, b) => a.name.localeCompare(b.name)).map((template) => (
              <div key={template.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h4 className="text-lg font-semibold text-gray-900">{template.name}</h4>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    <Dialog open={editingTemplate?.id === template.id} onOpenChange={(open) => setEditingTemplate(open ? template : null)}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" className="hover:bg-blue-50">
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Edit Prompt Template</DialogTitle>
                        </DialogHeader>
                        <PromptForm 
                          template={template} 
                          onSubmit={(data) => handleUpdate(template.id, data)} 
                        />
                      </DialogContent>
                    </Dialog>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>確認刪除</AlertDialogTitle>
                          <AlertDialogDescription>
                            您確定要刪除此模板嗎？此操作無法復原。
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>取消</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(template.id)}>
                            確定
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface PromptFormProps {
  template?: PromptTemplate;
  onSubmit: (data: any) => void;
}

interface PromptWizardProps {
  onComplete: (data: InsertPromptTemplate) => void;
  onClose: () => void;
}

function PromptWizard({ onComplete, onClose }: PromptWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [wizardData, setWizardData] = useState({
    modality: "",
    bodyPart: "",
    clinicalHistory: "",
    language: "",
    reportStyle: "",
    findingsCount: "",
    findingsDetail: "",
    reportSections: "",
    specialRequirements: ""
  });
  const { toast } = useToast();

  const generatePromptMutation = useMutation({
    mutationFn: async (data: typeof wizardData) => {
      const response = await apiRequest("POST", "/api/generate-wizard-prompt", data);
      return response.json();
    },
    onSuccess: (result) => {
      onComplete({
        name: result.name,
        content: result.content
      });
      onClose();
      toast({
        title: "Prompt Created",
        description: "AI-generated prompt template has been created successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Generation Failed",
        description: "Failed to generate prompt template. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleNext = () => {
    if (currentStep < 9) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsGenerating(true);
      generatePromptMutation.mutate(wizardData);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const updateWizardData = (key: string, value: string) => {
    setWizardData({ ...wizardData, [key]: value });
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <Label>這次影像的模態是什麼？勾選</Label>
            <Select value={wizardData.modality} onValueChange={(value) => updateWizardData("modality", value)}>
              <SelectTrigger>
                <SelectValue placeholder="選擇影像模態" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="X-ray">X-ray</SelectItem>
                <SelectItem value="CT">CT</SelectItem>
                <SelectItem value="MRI">MRI</SelectItem>
                <SelectItem value="Ultrasound">Ultrasound</SelectItem>
                <SelectItem value="Mammography">Mammography</SelectItem>
                <SelectItem value="其他">其他</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      case 2:
        return (
          <div className="space-y-4">
            <Label>影像檢查的部位是哪裡？勾選</Label>
            <Select value={wizardData.bodyPart} onValueChange={(value) => updateWizardData("bodyPart", value)}>
              <SelectTrigger>
                <SelectValue placeholder="選擇檢查部位" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="腦部">腦部</SelectItem>
                <SelectItem value="頭頸部">頭頸部</SelectItem>
                <SelectItem value="胸部">胸部</SelectItem>
                <SelectItem value="乳房">乳房</SelectItem>
                <SelectItem value="腹部與骨盆">腹部與骨盆</SelectItem>
                <SelectItem value="脊椎">脊椎</SelectItem>
                <SelectItem value="四肢">四肢</SelectItem>
                <SelectItem value="心血管">心血管</SelectItem>
                <SelectItem value="全身掃描">全身掃描</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      case 3:
        return (
          <div className="space-y-4">
            <Label>這個檢查的參數為何？</Label>
            <p className="text-sm text-gray-600">（請使用者輸入或選無）</p>
            <Textarea 
              value={wizardData.clinicalHistory}
              onChange={(e) => updateWizardData("clinicalHistory", e.target.value)}
              placeholder="請輸入檢查參數，或留空選擇無"
              className="min-h-[100px]"
            />
          </div>
        );
      case 4:
        return (
          <div className="space-y-4">
            <Label>您希望報告使用什麼語言？單選</Label>
            <Select value={wizardData.language} onValueChange={(value) => updateWizardData("language", value)}>
              <SelectTrigger>
                <SelectValue placeholder="選擇報告語言" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="中文">中文</SelectItem>
                <SelectItem value="英文">英文</SelectItem>
                <SelectItem value="中英文對照">中英文對照</SelectItem>
                <SelectItem value="其他">其他</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      case 5:
        return (
          <div className="space-y-4">
            <Label>您希望報告的風格或語氣如何？</Label>
            <Select value={wizardData.reportStyle} onValueChange={(value) => updateWizardData("reportStyle", value)}>
              <SelectTrigger>
                <SelectValue placeholder="選擇報告風格" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="述敘式">述敘式</SelectItem>
                <SelectItem value="條列式">條列式</SelectItem>
                <SelectItem value="其他">其他</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      case 6:
        return (
          <div className="space-y-4">
            <Label>條列式的話，要大約幾個findings？(2-10或跳過)</Label>
            <Select value={wizardData.findingsCount} onValueChange={(value) => updateWizardData("findingsCount", value)}>
              <SelectTrigger>
                <SelectValue placeholder="選擇findings數量" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2-3個">2-3個</SelectItem>
                <SelectItem value="4-5個">4-5個</SelectItem>
                <SelectItem value="6-7個">6-7個</SelectItem>
                <SelectItem value="8-10個">8-10個</SelectItem>
                <SelectItem value="跳過">跳過</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      case 7:
        return (
          <div className="space-y-4">
            <Label>您希望findings的內容的詳細程度？單選 (簡明/中等/詳細)</Label>
            <Select value={wizardData.findingsDetail} onValueChange={(value) => updateWizardData("findingsDetail", value)}>
              <SelectTrigger>
                <SelectValue placeholder="選擇詳細程度" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="簡明">簡明</SelectItem>
                <SelectItem value="中等">中等</SelectItem>
                <SelectItem value="詳細">詳細</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      case 8:
        return (
          <div className="space-y-4">
            <Label>您希望報告包含哪些部份？複選題 (影像參數/病史/findings/impression/其他)</Label>
            <div className="space-y-2">
              {["影像參數", "病史", "findings", "impression", "其他"].map((section) => (
                <div key={section} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id={section}
                    checked={wizardData.reportSections.includes(section)}
                    onChange={(e) => {
                      const currentSections = wizardData.reportSections.split(',').filter(Boolean);
                      if (e.target.checked) {
                        updateWizardData("reportSections", [...currentSections, section].join(','));
                      } else {
                        updateWizardData("reportSections", currentSections.filter(s => s !== section).join(','));
                      }
                    }}
                    className="rounded border-gray-300"
                  />
                  <label htmlFor={section} className="text-sm">{section}</label>
                </div>
              ))}
            </div>
          </div>
        );
      case 9:
        return (
          <div className="space-y-4">
            <Label>您還有其他特殊需求嗎？自行輸入</Label>
            <Textarea 
              value={wizardData.specialRequirements}
              onChange={(e) => updateWizardData("specialRequirements", e.target.value)}
              placeholder="請輸入任何特殊需求或要求"
              className="min-h-[100px]"
            />
          </div>
        );
      default:
        return null;
    }
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 1: return wizardData.modality !== "";
      case 2: return wizardData.bodyPart !== "";
      case 3: return true; // Optional field
      case 4: return wizardData.language !== "";
      case 5: return wizardData.reportStyle !== "";
      case 6: return wizardData.findingsCount !== "";
      case 7: return wizardData.findingsDetail !== "";
      case 8: return wizardData.reportSections !== "";
      case 9: return true; // Optional field
      default: return false;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-500">
          Step {currentStep} of 9
        </div>
        <div className="w-full max-w-xs bg-gray-200 rounded-full h-2 ml-4">
          <div 
            className="bg-purple-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(currentStep / 9) * 100}%` }}
          ></div>
        </div>
      </div>
      
      <div className="min-h-[120px]">
        {renderStep()}
      </div>
      
      <div className="flex justify-between">
        <Button 
          variant="outline" 
          onClick={handleBack}
          disabled={currentStep === 1}
        >
          Back
        </Button>
        <Button 
          onClick={handleNext}
          disabled={!isStepValid() || generatePromptMutation.isPending}
          className="bg-purple-600 hover:bg-purple-700"
        >
          {generatePromptMutation.isPending ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Generating...
            </>
          ) : currentStep === 9 ? (
            "Generate Prompt"
          ) : (
            "Next"
          )}
        </Button>
      </div>
    </div>
  );
}

function PromptForm({ template, onSubmit }: PromptFormProps) {
  const [formData, setFormData] = useState({
    name: template?.name || "",
    content: template?.content || ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Template name"
          required
        />
      </div>
      
      <div>
        <Label htmlFor="content">Prompt Content</Label>
        <Textarea
          id="content"
          value={formData.content}
          onChange={(e) => setFormData({ ...formData, content: e.target.value })}
          placeholder="Enter the prompt template content..."
          rows={8}
          required
        />
      </div>
      
      <Button type="submit" className="w-full">
        {template ? "Update Template" : "Create Template"}
      </Button>
    </form>
  );
}
