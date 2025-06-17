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
    <div className="mt-8">
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-6">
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

          <div className="space-y-4 ml-6">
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
    findingsDetail: "",
    impressionStyle: "",
    structureFormat: "",
    templateType: ""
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
    if (currentStep < 6) {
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
            <Label>What imaging modality?</Label>
            <Select value={wizardData.modality} onValueChange={(value) => updateWizardData("modality", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select imaging modality" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CT">CT Scan</SelectItem>
                <SelectItem value="MRI">MRI</SelectItem>
                <SelectItem value="X-ray">X-ray</SelectItem>
                <SelectItem value="Ultrasound">Ultrasound</SelectItem>
                <SelectItem value="Nuclear Medicine">Nuclear Medicine</SelectItem>
                <SelectItem value="Mammography">Mammography</SelectItem>
                <SelectItem value="Fluoroscopy">Fluoroscopy</SelectItem>
                <SelectItem value="PET/CT">PET/CT</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      
      case 2:
        return (
          <div className="space-y-4">
            <Label>What body part?</Label>
            <Select value={wizardData.bodyPart} onValueChange={(value) => updateWizardData("bodyPart", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select body part" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Head/Brain">Head/Brain</SelectItem>
                <SelectItem value="Neck">Neck</SelectItem>
                <SelectItem value="Chest">Chest</SelectItem>
                <SelectItem value="Abdomen">Abdomen</SelectItem>
                <SelectItem value="Pelvis">Pelvis</SelectItem>
                <SelectItem value="Spine">Spine</SelectItem>
                <SelectItem value="Extremities">Extremities</SelectItem>
                <SelectItem value="Musculoskeletal">Musculoskeletal</SelectItem>
                <SelectItem value="Cardiovascular">Cardiovascular</SelectItem>
                <SelectItem value="Whole Body">Whole Body</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      
      case 3:
        return (
          <div className="space-y-4">
            <Label>Include clinical history in report?</Label>
            <Select value={wizardData.clinicalHistory} onValueChange={(value) => updateWizardData("clinicalHistory", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select clinical history inclusion" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Yes">Yes - Include clinical history</SelectItem>
                <SelectItem value="No">No - Skip clinical history</SelectItem>
                <SelectItem value="Brief">Brief - Summary only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      
      case 4:
        return (
          <div className="space-y-4">
            <Label>Findings Detail Level</Label>
            <Select value={wizardData.findingsDetail} onValueChange={(value) => updateWizardData("findingsDetail", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select findings detail level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Brief">Brief - Focus only on significant abnormalities or clinically relevant findings</SelectItem>
                <SelectItem value="Moderate">Moderate - Include some normal structures and abnormalities</SelectItem>
                <SelectItem value="Comprehensive">Comprehensive - Systematically describe all visible anatomical structures</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      
      case 5:
        return (
          <div className="space-y-4">
            <Label>Impression Style</Label>
            <Select value={wizardData.impressionStyle} onValueChange={(value) => updateWizardData("impressionStyle", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select impression style" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Diagnosis Only">Diagnosis Only - List diagnoses without supporting rationale</SelectItem>
                <SelectItem value="Diagnosis with Rationale">Diagnosis with Rationale - Include diagnosis and supporting evidence</SelectItem>
                <SelectItem value="Include Recommendations">Include Recommendations - Add follow-up or additional imaging suggestions</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      
      case 6:
        return (
          <div className="space-y-4">
            <Label>Structure Format</Label>
            <Select value={wizardData.structureFormat} onValueChange={(value) => updateWizardData("structureFormat", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select structure format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="prose">Prose - Narrative paragraph format</SelectItem>
                <SelectItem value="bulleted">Bulleted List - Structured findings and impression</SelectItem>
                <SelectItem value="ACR">Template Format - ACR standard template</SelectItem>
                <SelectItem value="institutional">Template Format - Institutional template</SelectItem>
                <SelectItem value="custom">Template Format - Custom template</SelectItem>
              </SelectContent>
            </Select>
            {wizardData.structureFormat === "custom" && (
              <div className="mt-4">
                <Label>Custom Template Type</Label>
                <Input
                  value={wizardData.templateType}
                  onChange={(e) => updateWizardData("templateType", e.target.value)}
                  placeholder="Describe your custom template format"
                />
              </div>
            )}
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
      case 3: return wizardData.clinicalHistory !== "";
      case 4: return wizardData.findingsDetail !== "";
      case 5: return wizardData.impressionStyle !== "";
      case 6: return wizardData.structureFormat !== "" && (wizardData.structureFormat !== "custom" || wizardData.templateType !== "");
      default: return false;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-500">
          Step {currentStep} of 6
        </div>
        <div className="w-full max-w-xs bg-gray-200 rounded-full h-2 ml-4">
          <div 
            className="bg-purple-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(currentStep / 6) * 100}%` }}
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
          ) : currentStep === 6 ? (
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
