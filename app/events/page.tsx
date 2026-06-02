import { addEventModel, addEventProduct, createEvent } from "@/server/masters/actions";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { getSupabaseAdmin } from "@/lib/supabase";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, Td, Th } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

function relationName(relation: { name: string } | { name: string }[] | null | undefined) {
  const item = Array.isArray(relation) ? relation[0] : relation;
  return item?.name ?? "-";
}

export default async function EventsPage() {
  const user = await requireUser();
  const editable = can(user.role, "manageEvents");
  const supabase = getSupabaseAdmin();
  const [{ data: events }, { data: models }, { data: products }, { data: eventProducts }] =
    await Promise.all([
      supabase.from("events").select("id, name, event_date, status, memo").order("event_date", { ascending: false }),
      supabase.from("models").select("id, name").eq("status", "active").order("sort_order"),
      supabase.from("products").select("id, name, default_price").eq("status", "active").order("name"),
      supabase
        .from("event_products")
        .select("id, event_id, event_price, events(name), products(name)")
        .order("created_at", { ascending: false }),
    ]);

  return (
    <PageShell title="イベント管理">
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {editable ? (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>イベント登録</CardTitle>
              </CardHeader>
              <form action={createEvent} className="space-y-3">
                <Input name="name" placeholder="イベント名" required />
                <Input name="event_date" type="date" required />
                <Select name="status" defaultValue="draft">
                  <option value="draft">下書き</option>
                  <option value="active">開催中 / 有効</option>
                  <option value="closed">終了</option>
                  <option value="cancelled">キャンセル</option>
                </Select>
                <Textarea name="memo" placeholder="メモ" />
                <Button type="submit">登録</Button>
              </form>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>参加モデル設定</CardTitle>
              </CardHeader>
              <form action={addEventModel} className="space-y-3">
                <Select name="event_id" required>
                  {(events ?? []).map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.name}
                    </option>
                  ))}
                </Select>
                <Select name="model_id" required>
                  {(models ?? []).map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name}
                    </option>
                  ))}
                </Select>
                <Button type="submit">追加</Button>
              </form>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>イベント商品価格</CardTitle>
              </CardHeader>
              <form action={addEventProduct} className="space-y-3">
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
                      {product.name} ({formatCurrency(product.default_price)})
                    </option>
                  ))}
                </Select>
                <Input name="event_price" placeholder="イベント価格" type="number" min="0" required />
                <Button type="submit">設定</Button>
              </form>
            </Card>
          </div>
        ) : null}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>イベント一覧</CardTitle>
            </CardHeader>
            <Table>
              <thead>
                <tr>
                  <Th>イベント</Th>
                  <Th>日付</Th>
                  <Th>状態</Th>
                  <Th>メモ</Th>
                </tr>
              </thead>
              <tbody>
                {(events ?? []).map((event) => (
                  <tr key={event.id}>
                    <Td>{event.name}</Td>
                    <Td>{formatDate(event.event_date)}</Td>
                    <Td>{event.status}</Td>
                    <Td>{event.memo ?? "-"}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>イベント商品</CardTitle>
            </CardHeader>
            <Table>
              <thead>
                <tr>
                  <Th>イベント</Th>
                  <Th>商品</Th>
                  <Th>価格</Th>
                </tr>
              </thead>
              <tbody>
                {(eventProducts ?? []).map((row) => (
                  <tr key={row.id}>
                    <Td>{relationName(row.events)}</Td>
                    <Td>{relationName(row.products)}</Td>
                    <Td>{formatCurrency(row.event_price)}</Td>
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
