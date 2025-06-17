import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";

interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  createdAt: string;
  updatedAt: string;
}

export default function AdminPage() {
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [adminCurrentPassword, setAdminCurrentPassword] = useState("");
  const [adminNewPassword, setAdminNewPassword] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: users, isLoading, error } = useQuery<AdminUser[]>({
    queryKey: ["/api/admin/users"],
    retry: false,
  });

  const updateUserPasswordMutation = useMutation({
    mutationFn: async (data: { userId: string; password: string }) => {
      try {
        return await apiRequest(`/api/admin/users/${data.userId}/password`, "POST", { password: data.password });
      } catch (error) {
        console.error("Password update API error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: "成功",
        description: "用戶密碼已更新",
      });
      setSelectedUser(null);
      setNewPassword("");
      setDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
    },
    onError: (error: any) => {
      console.error("Password update mutation error:", error);
      toast({
        title: "錯誤",
        description: error.message || "密碼更新失敗",
        variant: "destructive",
      });
    },
  });

  const updateAdminPasswordMutation = useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      try {
        return await apiRequest("/api/admin/change-password", "POST", data);
      } catch (error) {
        console.error("Admin password update API error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: "成功",
        description: "管理員密碼已更新",
      });
      setAdminCurrentPassword("");
      setAdminNewPassword("");
    },
    onError: (error: any) => {
      console.error("Admin password update mutation error:", error);
      toast({
        title: "錯誤",
        description: error.message || "管理員密碼更新失敗",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  const handleUpdateUserPassword = () => {
    if (!selectedUser || !newPassword) return;
    updateUserPasswordMutation.mutate({
      userId: selectedUser.id,
      password: newPassword,
    });
  };

  const handleUpdateAdminPassword = () => {
    if (!adminCurrentPassword || !adminNewPassword) return;
    updateAdminPasswordMutation.mutate({
      currentPassword: adminCurrentPassword,
      newPassword: adminNewPassword,
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl">載入中...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-xl text-red-600 mb-4">無法載入管理員資料</div>
          <Button onClick={() => window.location.href = "/"}>返回首頁</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">UltraNeuron 管理後台</h1>
            <p className="text-gray-600">用戶管理系統</p>
          </div>
          <Button onClick={handleLogout} variant="outline">
            登出
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">所有用戶列表</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>用戶 ID</TableHead>
                    <TableHead>電子郵件</TableHead>
                    <TableHead>姓名</TableHead>
                    <TableHead>密碼</TableHead>
                    <TableHead>創建時間</TableHead>
                    <TableHead>最後更新</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users && users.length > 0 ? (
                    users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-mono text-sm">
                          {user.id}
                        </TableCell>
                        <TableCell>{user.email || "無"}</TableCell>
                        <TableCell>
                          {user.firstName || user.lastName 
                            ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
                            : "無"
                          }
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {user.password || "無"}
                        </TableCell>
                        <TableCell>
                          {user.createdAt 
                            ? format(new Date(user.createdAt), "yyyy年MM月dd日 HH:mm", { locale: zhCN })
                            : "無"
                          }
                        </TableCell>
                        <TableCell>
                          {user.updatedAt 
                            ? format(new Date(user.updatedAt), "yyyy年MM月dd日 HH:mm", { locale: zhCN })
                            : "無"
                          }
                        </TableCell>
                        <TableCell>
                          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                            <DialogTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setDialogOpen(true);
                                }}
                              >
                                修改密碼
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>修改用戶密碼</DialogTitle>
                                <DialogDescription>
                                  為選定的用戶設置新密碼
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <label className="text-sm font-medium">用戶郵箱</label>
                                  <Input value={selectedUser?.email || ""} disabled />
                                </div>
                                <div>
                                  <label className="text-sm font-medium">新密碼</label>
                                  <Input
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="輸入新密碼"
                                  />
                                </div>
                                <Button 
                                  onClick={handleUpdateUserPassword}
                                  disabled={updateUserPasswordMutation.isPending || !newPassword}
                                  className="w-full"
                                >
                                  {updateUserPasswordMutation.isPending ? "更新中..." : "確認更新"}
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                        目前沒有用戶資料
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-blue-600">
                {users?.length || 0}
              </div>
              <p className="text-gray-600">總用戶數</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">
                {users?.filter((user) => {
                  const lastWeek = new Date();
                  lastWeek.setDate(lastWeek.getDate() - 7);
                  return user.createdAt && new Date(user.createdAt) > lastWeek;
                }).length || 0}
              </div>
              <p className="text-gray-600">本週新用戶</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-purple-600">
                {users?.filter((user) => {
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  return user.updatedAt && new Date(user.updatedAt) > today;
                }).length || 0}
              </div>
              <p className="text-gray-600">今日活躍用戶</p>
            </CardContent>
          </Card>
        </div>

        {/* Admin Password Management */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-xl">管理員密碼管理</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-w-md space-y-4">
              <div>
                <label className="text-sm font-medium">當前密碼</label>
                <Input
                  type="password"
                  value={adminCurrentPassword}
                  onChange={(e) => setAdminCurrentPassword(e.target.value)}
                  placeholder="輸入當前管理員密碼"
                />
              </div>
              <div>
                <label className="text-sm font-medium">新密碼</label>
                <Input
                  type="password"
                  value={adminNewPassword}
                  onChange={(e) => setAdminNewPassword(e.target.value)}
                  placeholder="輸入新密碼"
                />
              </div>
              <Button 
                onClick={handleUpdateAdminPassword}
                disabled={updateAdminPasswordMutation.isPending || !adminCurrentPassword || !adminNewPassword}
              >
                {updateAdminPasswordMutation.isPending ? "更新中..." : "更新管理員密碼"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}