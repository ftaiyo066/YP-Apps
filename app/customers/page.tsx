import { createCustomer, grantBenefit } from "@/server/masters/actions";
import { requireUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, Td, Th } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

function favoriteModelNames(
  favorites: { models: { name: string } | { name: string }[] | null }[] | null | undefined,
) {
  return (
    favorites
      ?.map((favorite) => {
        const model = Array.isArray(favorite.models) ? favorite.models[0] : favorite.models;
        return model?.name;
      })
      .filter(Boolean)
      .join(", ") || "-"
  );
}

export default async function CustomersPage() {
  await requireUser();
  const supabase = getSupabaseAdmin();
  const [{ data: customers }, { data: models }, { data: benefits }, { data: events }] =
    await Promise.all([
      supabase
        .from("customers")
        .select("id, name, group_name, memo, caution_note, status, customer_favorite_models(models(name))")
        .order("created_at", { ascending: false }),
      supabase.from("models").select("id, name").eq("status", "active").order("sort_order"),
      supabase.from("benefits").select("id, name").eq("status", "active").order("name"),
      supabase.from("events").select("id, name").order("event_date", { ascending: false }),
    ]);

  return (
    <PageShell title="顧客管理">
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>顧客登録</CardTitle>
            </CardHeader>
            <form action={createCustomer} className="space-y-3">
              <Input name="name" placeholder="顧客名" required />
              <Input name="group_name" placeholder="所属" />
              <Select name="model_id" defaultValue="">
                <option value="">推しモデルなし</option>
                {(models ?? []).map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </Select>
              <Textarea name="memo" placeholder="通常メモ" />
              <Textarea name="caution_note" placeholder="注意点" />
              <Button type="submit">登録</Button>
            </form>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>特典手動付与</CardTitle>
            </CardHeader>
            <form action={grantBenefit} className="space-y-3">
              <Select name="customer_id" required>
                {(customers ?? []).map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </Select>
              <Select name="benefit_id" required>
                {(benefits ?? []).map((benefit) => (
                  <option key={benefit.id} value={benefit.id}>
                    {benefit.name}
                  </option>
                ))}
              </Select>
              <Select name="model_id" defaultValue="">
                <option value="">モデルなし</option>
                {(models ?? []).map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </Select>
              <Select name="event_id" defaultValue="">
                <option value="">イベントなし</option>
                {(events ?? []).map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name}
                  </option>
                ))}
              </Select>
              <Textarea name="memo" placeholder="メモ" />
              <Button type="submit">特典付与</Button>
            </form>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>顧客一覧</CardTitle>
          </CardHeader>
          <Table>
            <thead>
              <tr>
                <Th>名前</Th>
                <Th>所属</Th>
                <Th>推し</Th>
                <Th>メモ</Th>
                <Th>注意点</Th>
              </tr>
            </thead>
            <tbody>
              {(customers ?? []).map((customer) => (
                <tr key={customer.id}>
                  <Td>{customer.name}</Td>
                  <Td>{customer.group_name ?? "-"}</Td>
                  <Td>{favoriteModelNames(customer.customer_favorite_models)}</Td>
                  <Td>{customer.memo ?? "-"}</Td>
                  <Td>{customer.caution_note ?? "-"}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </PageShell>
  );
}
