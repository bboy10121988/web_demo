import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Trash2, Edit, Plus } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Abbreviation, InsertAbbreviation } from "@shared/schema";

export default function AbbreviationManagement() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAbbreviation, setEditingAbbreviation] = useState<Abbreviation | null>(null);
  const [abbreviationText, setAbbreviationText] = useState("");
  const [fullFormText, setFullFormText] = useState("");
  const { toast } = useToast();

  const { data: abbreviations = [], isLoading } = useQuery<Abbreviation[]>({
    queryKey: ["/api/abbreviations"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertAbbreviation) => {
      return await apiRequest("POST", "/api/abbreviations", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/abbreviations"] });
      setIsDialogOpen(false);
      setAbbreviationText("");
      setFullFormText("");
      toast({
        title: "簡寫新增成功",
        description: "自定義簡寫已成功新增。",
      });
    },
    onError: () => {
      toast({
        title: "錯誤",
        description: "新增簡寫失敗。",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<Abbreviation> }) => {
      return await apiRequest("PATCH", `/api/abbreviations/${data.id}`, data.updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/abbreviations"] });
      setIsDialogOpen(false);
      setEditingAbbreviation(null);
      setAbbreviationText("");
      setFullFormText("");
      toast({
        title: "簡寫更新成功",
        description: "自定義簡寫已成功更新。",
      });
    },
    onError: () => {
      toast({
        title: "錯誤",
        description: "更新簡寫失敗。",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/abbreviations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/abbreviations"] });
      toast({
        title: "簡寫刪除成功",
        description: "自定義簡寫已成功刪除。",
      });
    },
    onError: () => {
      toast({
        title: "錯誤",
        description: "刪除簡寫失敗。",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!abbreviationText.trim() || !fullFormText.trim()) {
      toast({
        title: "錯誤",
        description: "簡寫和完整形式都不能為空。",
        variant: "destructive",
      });
      return;
    }

    if (editingAbbreviation) {
      updateMutation.mutate({
        id: editingAbbreviation.id,
        updates: {
          abbreviation: abbreviationText.trim(),
          fullForm: fullFormText.trim(),
        },
      });
    } else {
      createMutation.mutate({
        abbreviation: abbreviationText.trim(),
        fullForm: fullFormText.trim(),
      });
    }
  };

  const openEditDialog = (abbreviation: Abbreviation) => {
    setEditingAbbreviation(abbreviation);
    setAbbreviationText(abbreviation.abbreviation);
    setFullFormText(abbreviation.fullForm);
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingAbbreviation(null);
    setAbbreviationText("");
    setFullFormText("");
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate(id);
  };

  return (
    <Card className="hover:shadow-md transition-shadow border-2 border-gray-300 h-full">
      <CardContent className="p-6 h-full flex flex-col">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">自定簡寫表設定區</h3>
          <div className="flex space-x-3">
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  onClick={openCreateDialog}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-lg"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  新增簡寫
                </Button>
              </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingAbbreviation ? "編輯簡寫" : "新增簡寫"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="abbreviation">簡寫</Label>
                  <Input
                    id="abbreviation"
                    value={abbreviationText}
                    onChange={(e) => setAbbreviationText(e.target.value)}
                    placeholder="例如：fd"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="fullForm">完整形式</Label>
                  <Input
                    id="fullForm"
                    value={fullFormText}
                    onChange={(e) => setFullFormText(e.target.value)}
                    placeholder="例如：flow diverter"
                    className="mt-1"
                  />
                </div>
                <div className="flex justify-end space-x-2 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsDialogOpen(false)}
                  >
                    取消
                  </Button>
                  <Button 
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                  >
                    {editingAbbreviation ? "更新" : "新增"}
                  </Button>
                </div>
              </form>
            </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto ml-6">
          {isLoading ? (
            <div className="text-center py-4 text-gray-500">載入中...</div>
          ) : abbreviations.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>尚未設定任何自定義簡寫</p>
              <p className="text-sm mt-2">點擊「新增簡寫」開始建立您的縮寫字典</p>
            </div>
          ) : (
            <div className="space-y-4">
            {abbreviations.map((abbreviation) => (
              <div
                key={abbreviation.id}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                    <span className="font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                      {abbreviation.abbreviation}
                    </span>
                    <span className="text-gray-600">→</span>
                    <span className="text-gray-900">{abbreviation.fullForm}</span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditDialog(abbreviation)}
                    className="h-8 w-8 p-0"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>確認刪除</AlertDialogTitle>
                        <AlertDialogDescription>
                          確定要刪除簡寫「{abbreviation.abbreviation}」嗎？此操作無法復原。
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>取消</AlertDialogCancel>
                        <AlertDialogAction 
                          onClick={() => handleDelete(abbreviation.id)}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          刪除
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                  </div>
                </div>
              </div>
            ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}