import { createModel } from "@/server/masters/actions";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { getSupabaseAdmin } from "@/lib/supabase";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, Td, Th } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

export default async function ModelsPage() {
  const user = await requireUser();
  const editable = can(user.role, "manageModels");
  const { data: models } = await getSupabaseAdmin()
    .from("models")
    .select("id, name, group_name, status, sort_order, memo")
    .order("sort_order", { ascending: true });

  return (
    <PageShell title="モデル管理">
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {editable ? (
          <Card>
            <CardHeader>
              <CardTitle>モデル登録</CardTitle>
            </CardHeader>
            <form action={createModel} className="space-y-3">
              <Input name="name" placeholder="モデル名" required />
              <Input name="group_name" placeholder="所属/グループ" />
              <Input name="sort_order" placeholder="表示順" type="number" />
              <Select name="status" defaultValue="active">
                <option value="active">有効</option>
                <option value="inactive">停止</option>
              </Select>
              <Textarea name="memo" placeholder="メモ" />
              <Button type="submit">登録</Button>
            </form>
          </Card>
        ) : null}
        <Card>
          <CardHeader>
            <CardTitle>モデル一覧</CardTitle>
          </CardHeader>
          <Table>
            <thead>
              <tr>
                <Th>名前</Th>
                <Th>所属</Th>
                <Th>状態</Th>
                <Th>表示順</Th>
                <Th>メモ</Th>
              </tr>
            </thead>
            <tbody>
              {(models ?? []).map((model) => (
                <tr key={model.id}>
                  <Td>{model.name}</Td>
                  <Td>{model.group_name ?? "-"}</Td>
                  <Td>{model.status}</Td>
                  <Td>{model.sort_order}</Td>
                  <Td>{model.memo ?? "-"}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </PageShell>
  );
}
