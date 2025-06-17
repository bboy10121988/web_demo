import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  createdAt: string;
  updatedAt: string;
}

export default function AdminPage() {
  const { data: users, isLoading, error } = useQuery({
    queryKey: ["/api/admin/users"],
    retry: false,
  });

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/";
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
                    <TableHead>創建時間</TableHead>
                    <TableHead>最後更新</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users && users.length > 0 ? (
                    users.map((user: AdminUser) => (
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
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-gray-500">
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
                {users?.filter((user: AdminUser) => {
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
                {users?.filter((user: AdminUser) => {
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  return user.updatedAt && new Date(user.updatedAt) > today;
                }).length || 0}
              </div>
              <p className="text-gray-600">今日活躍用戶</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}