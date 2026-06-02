import { createInventoryMovement } from "@/server/masters/actions";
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

function relationName(
  relation: { name: string } | { name: string }[] | null | undefined,
  fallback = "-",
) {
  const item = Array.isArray(relation) ? relation[0] : relation;
  return item?.name ?? fallback;
}

export default async function InventoryPage() {
  const user = await requireUser();
  const editable = can(user.role, "manageInventory");
  const supabase = getSupabaseAdmin();
  const [{ data: events }, { data: products }, { data: models }, { data: remaining }, { data: movements }] =
    await Promise.all([
      supabase.from("events").select("id, name").order("event_date", { ascending: false }),
      supabase.from("products").select("id, name").eq("stock_managed", true).eq("status", "active").order("name"),
      supabase.from("models").select("id, name").eq("status", "active").order("sort_order"),
      supabase.from("report_inventory_remaining").select("*").order("event_date", { ascending: false }),
      supabase
        .from("inventory_movements")
        .select("id, movement_type, quantity, memo, created_at, events(name), products(name), models(name), users(name)")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  return (
    <PageShell title="在庫管理">
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {editable ? (
          <Card>
            <CardHeader>
              <CardTitle>在庫登録・調整</CardTitle>
            </CardHeader>
            <form action={createInventoryMovement} className="space-y-3">
              <Select name="event_id" required>
                {(events ?? []).map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name}
                  </option>
                ))}
              </Select>
              <Select name="product_id" required>
                {(products ?? []).map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </Select>
              <Select name="model_id" defaultValue="">
                <option value="">イベント全体在庫</option>
                {(models ?? []).map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </Select>
              <Select name="movement_type" defaultValue="initial">
                <option value="initial">初期投入</option>
                <option value="additional">追加</option>
                <option value="adjustment">調整</option>
                <option value="return">返品</option>
                <option value="discard">破棄</option>
              </Select>
              <Input name="quantity" placeholder="数量" type="number" min="1" required />
              <Textarea name="memo" placeholder="メモ" />
              <Button type="submit">登録</Button>
            </form>
          </Card>
        ) : null}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>在庫残数</CardTitle>
            </CardHeader>
            <Table>
              <thead>
                <tr>
                  <Th>イベント</Th>
                  <Th>商品</Th>
                  <Th>モデル</Th>
                  <Th>初期</Th>
                  <Th>追加</Th>
                  <Th>販売</Th>
                  <Th>残数</Th>
                </tr>
              </thead>
              <tbody>
                {(remaining ?? []).map((row) => (
                  <tr key={row.inventory_id}>
                    <Td>{row.event_name}</Td>
                    <Td>{row.product_name}</Td>
                    <Td>{row.model_name ?? "全体"}</Td>
                    <Td>{row.initial_quantity}</Td>
                    <Td>{row.additional_quantity}</Td>
                    <Td>{row.sold_quantity}</Td>
                    <Td>{row.remaining_quantity}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>在庫履歴</CardTitle>
            </CardHeader>
            <Table>
              <thead>
                <tr>
                  <Th>日時</Th>
                  <Th>種別</Th>
                  <Th>商品</Th>
                  <Th>モデル</Th>
                  <Th>数量</Th>
                  <Th>担当</Th>
                </tr>
              </thead>
              <tbody>
                {(movements ?? []).map((row) => (
                  <tr key={row.id}>
                    <Td>{formatDate(row.created_at)}</Td>
                    <Td>{row.movement_type}</Td>
                    <Td>{relationName(row.products)}</Td>
                    <Td>{relationName(row.models, "全体")}</Td>
                    <Td>{row.quantity}</Td>
                    <Td>{relationName(row.users)}</Td>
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
