import { createBenefit } from "@/server/masters/actions";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { getSupabaseAdmin } from "@/lib/supabase";
import { formatDate } from "@/lib/utils";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, Td, Th } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

export default async function BenefitsPage() {
  const user = await requireUser();
  const editable = can(user.role, "manageBenefits");
  const supabase = getSupabaseAdmin();
  const [{ data: benefits }, { data: pending }] = await Promise.all([
    supabase.from("benefits").select("id, name, category, description, status").order("created_at"),
    supabase.from("report_pending_benefits").select("*").order("granted_at", { ascending: false }),
  ]);

  return (
    <PageShell title="特典管理">
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {editable ? (
          <Card>
            <CardHeader>
              <CardTitle>特典登録</CardTitle>
            </CardHeader>
            <form action={createBenefit} className="space-y-3">
              <Input name="name" placeholder="特典名" required />
              <Input name="category" placeholder="カテゴリ" />
              <Textarea name="description" placeholder="説明" />
              <Select name="status" defaultValue="active">
                <option value="active">有効</option>
                <option value="inactive">停止</option>
              </Select>
              <Button type="submit">登録</Button>
            </form>
          </Card>
        ) : null}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>特典一覧</CardTitle>
            </CardHeader>
            <Table>
              <thead>
                <tr>
                  <Th>特典</Th>
                  <Th>カテゴリ</Th>
                  <Th>状態</Th>
                  <Th>説明</Th>
                </tr>
              </thead>
              <tbody>
                {(benefits ?? []).map((benefit) => (
                  <tr key={benefit.id}>
                    <Td>{benefit.name}</Td>
                    <Td>{benefit.category ?? "-"}</Td>
                    <Td>{benefit.status}</Td>
                    <Td>{benefit.description ?? "-"}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>未渡し特典</CardTitle>
            </CardHeader>
            <Table>
              <thead>
                <tr>
                  <Th>顧客</Th>
                  <Th>特典</Th>
                  <Th>イベント</Th>
                  <Th>モデル</Th>
                  <Th>付与日</Th>
                </tr>
              </thead>
              <tbody>
                {(pending ?? []).map((row) => (
                  <tr key={row.benefit_history_id}>
                    <Td>{row.customer_name}</Td>
                    <Td>{row.benefit_name}</Td>
                    <Td>{row.event_name ?? "-"}</Td>
                    <Td>{row.model_name ?? "-"}</Td>
                    <Td>{formatDate(row.granted_at)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}
