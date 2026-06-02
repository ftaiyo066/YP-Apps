import { createProduct } from "@/server/masters/actions";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { getSupabaseAdmin } from "@/lib/supabase";
import { formatCurrency } from "@/lib/utils";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, Td, Th } from "@/components/ui/table";

export default async function ProductsPage() {
  const user = await requireUser();
  const editable = can(user.role, "manageProducts");
  const { data: products } = await getSupabaseAdmin()
    .from("products")
    .select("id, name, category, default_price, cost, stock_managed, status")
    .order("created_at", { ascending: false });

  return (
    <PageShell title="商品管理">
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {editable ? (
          <Card>
            <CardHeader>
              <CardTitle>商品登録</CardTitle>
            </CardHeader>
            <form action={createProduct} className="space-y-3">
              <Input name="name" placeholder="商品名" required />
              <Input name="category" placeholder="カテゴリ" />
              <Input name="default_price" placeholder="通常価格" type="number" min="0" required />
              <Input name="cost" placeholder="原価" type="number" min="0" />
              <label className="flex items-center gap-2 text-sm">
                <input name="stock_managed" type="checkbox" defaultChecked />
                在庫管理対象
              </label>
              <Select name="status" defaultValue="active">
                <option value="active">有効</option>
                <option value="inactive">停止</option>
              </Select>
              <Button type="submit">登録</Button>
            </form>
          </Card>
        ) : null}
        <Card>
          <CardHeader>
            <CardTitle>商品一覧</CardTitle>
          </CardHeader>
          <Table>
            <thead>
              <tr>
                <Th>商品</Th>
                <Th>カテゴリ</Th>
                <Th>通常価格</Th>
                <Th>原価</Th>
                <Th>在庫</Th>
                <Th>状態</Th>
              </tr>
            </thead>
            <tbody>
              {(products ?? []).map((product) => (
                <tr key={product.id}>
                  <Td>{product.name}</Td>
                  <Td>{product.category ?? "-"}</Td>
                  <Td>{formatCurrency(product.default_price)}</Td>
                  <Td>{formatCurrency(product.cost)}</Td>
                  <Td>{product.stock_managed ? "対象" : "対象外"}</Td>
                  <Td>{product.status}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </PageShell>
  );
}
