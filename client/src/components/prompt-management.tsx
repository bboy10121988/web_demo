import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Edit, Trash2 } from "lucide-react";
import type { PromptTemplate, InsertPromptTemplate } from "@shared/schema";

export default function PromptManagement() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<PromptTemplate | null>(null);
  const { toast } = useToast();

  const { data: templates = [], isLoading } = useQuery<PromptTemplate[]>({
    queryKey: ["/api/prompt-templates"]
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
    if (confirm("Are you sure you want to delete this prompt template?")) {
      deleteMutation.mutate(id);
    }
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
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-900">Prompt Management</h3>
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button className="bg-green-600 hover:bg-green-700 text-white font-semibold shadow-lg">
                  <Plus className="mr-2 h-4 w-4" />
                  New Prompt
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

          <div className="space-y-4">
            {templates.map((template) => (
              <div key={template.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow bg-white">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h4 className="text-lg font-semibold text-gray-900 mb-2">{template.name}</h4>
                    <div className="text-xs text-gray-500 mb-3">
                      Created: {new Date(template.createdAt!).toLocaleDateString()}
                    </div>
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
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleDelete(template.id)}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>
                <div className="bg-gray-50 rounded-md p-3 mt-3">
                  <p className="text-xs text-gray-600 font-mono leading-relaxed line-clamp-3">
                    {template.content.substring(0, 200)}...
                  </p>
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
