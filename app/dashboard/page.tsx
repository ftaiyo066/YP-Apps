import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { formatCurrency, formatDate } from "@/lib/utils";

export default async function DashboardPage() {
  const user = await requireUser();
  const supabase = getSupabaseAdmin();
  const today = new Date().toISOString().slice(0, 10);
  const [
    { data: todayEvents },
    { data: monthly },
    { data: modelSales },
    { data: productSales },
    { data: lowInventory },
    { data: pendingBenefits },
  ] = await Promise.all([
    supabase.from("events").select("id, name, event_date, status").eq("event_date", today),
    supabase.from("report_dashboard_month").select("*").single(),
    supabase.from("report_model_sales").select("*").order("total_amount", { ascending: false }).limit(5),
    supabase.from("report_product_sales").select("*").order("quantity_sold", { ascending: false }).limit(5),
    supabase.from("report_inventory_remaining").select("*").lte("remaining_quantity", 5).limit(5),
    supabase.from("report_pending_benefits").select("*").order("granted_at", { ascending: false }).limit(5),
  ]);

  return (
    <PageShell title="ダッシュボード">
      <div className="mb-6">
        <p className="text-sm text-slate-500">ログイン中: {user.name}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardTitle>今日のイベント</CardTitle>
          <p className="mt-3 text-2xl font-bold">{todayEvents?.length ?? 0}件</p>
        </Card>
        <Card>
          <CardTitle>今月売上</CardTitle>
          <p className="mt-3 text-2xl font-bold">{formatCurrency(monthly?.total_amount ?? 0)}</p>
        </Card>
        <Card>
          <CardTitle>未渡し特典</CardTitle>
          <p className="mt-3 text-2xl font-bold">{pendingBenefits?.length ?? 0}件</p>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>モデル別売上ランキング</CardTitle>
          </CardHeader>
          <Table>
            <thead>
              <tr>
                <Th>モデル</Th>
                <Th>売上</Th>
              </tr>
            </thead>
            <tbody>
              {(modelSales ?? []).map((row) => (
                <tr key={row.model_id}>
                  <Td>{row.model_name}</Td>
                  <Td>{formatCurrency(row.total_amount)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>商品別販売数ランキング</CardTitle>
          </CardHeader>
          <Table>
            <thead>
              <tr>
                <Th>商品</Th>
                <Th>販売数</Th>
              </tr>
            </thead>
            <tbody>
              {(productSales ?? []).map((row) => (
                <tr key={row.product_id}>
                  <Td>{row.product_name}</Td>
                  <Td>{row.quantity_sold}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>在庫不足候補</CardTitle>
          </CardHeader>
          <Table>
            <thead>
              <tr>
                <Th>イベント</Th>
                <Th>商品</Th>
                <Th>残数</Th>
              </tr>
            </thead>
            <tbody>
              {(lowInventory ?? []).map((row) => (
                <tr key={row.inventory_id}>
                  <Td>{row.event_name}</Td>
                  <Td>{row.product_name}</Td>
                  <Td>{row.remaining_quantity}</Td>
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
                <Th>付与日</Th>
              </tr>
            </thead>
            <tbody>
              {(pendingBenefits ?? []).map((row) => (
                <tr key={row.benefit_history_id}>
                  <Td>{row.customer_name}</Td>
                  <Td>{row.benefit_name}</Td>
                  <Td>{formatDate(row.granted_at)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
      <div className="mt-6">
        <Link className="text-sm font-medium text-slate-700 underline" href="/reports">
          詳細な集計を見る
        </Link>
      </div>
    </PageShell>
  );
}
