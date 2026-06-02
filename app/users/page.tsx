import { createUser } from "@/server/masters/actions";
import { requireRole } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { formatDate } from "@/lib/utils";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, Td, Th } from "@/components/ui/table";

export default async function UsersPage() {
  await requireRole(["admin"]);
  const { data: users } = await getSupabaseAdmin()
    .from("users")
    .select("id, name, role, login_id, status, last_login_at")
    .order("created_at", { ascending: false });

  return (
    <PageShell title="ユーザー管理">
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>ユーザー作成</CardTitle>
          </CardHeader>
          <form action={createUser} className="space-y-3">
            <Input name="name" placeholder="名前" required />
            <Input name="login_id" placeholder="login-id" required />
            <Select name="role" defaultValue="staff">
              <option value="admin">管理者</option>
              <option value="manager">マネージャー</option>
              <option value="staff">社員</option>
              <option value="model">モデル</option>
            </Select>
            <Select name="status" defaultValue="active">
              <option value="active">有効</option>
              <option value="inactive">停止</option>
            </Select>
            <Button type="submit">作成</Button>
          </form>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>ユーザー一覧</CardTitle>
          </CardHeader>
          <Table>
            <thead>
              <tr>
                <Th>名前</Th>
                <Th>ロール</Th>
                <Th>ログインID</Th>
                <Th>状態</Th>
                <Th>最終ログイン</Th>
              </tr>
            </thead>
            <tbody>
              {(users ?? []).map((user) => (
                <tr key={user.id}>
                  <Td>{user.name}</Td>
                  <Td>{user.role}</Td>
                  <Td>{user.login_id}</Td>
                  <Td>{user.status}</Td>
                  <Td>{formatDate(user.last_login_at)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </PageShell>
  );
}
