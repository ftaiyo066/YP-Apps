import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { formatCurrency, formatDate } from "@/lib/utils";

export default async function ReportsPage() {
  await requireUser();
  const supabase = getSupabaseAdmin();
  const [
    { data: modelSales },
    { data: customerPurchases },
    { data: productSales },
    { data: eventSales },
    { data: monthlySales },
    { data: favoriteSales },
  ] = await Promise.all([
    supabase.from("report_model_sales").select("*").order("total_amount", { ascending: false }),
    supabase.from("report_customer_purchases").select("*").order("total_amount", { ascending: false }),
    supabase.from("report_product_sales").select("*").order("quantity_sold", { ascending: false }),
    supabase.from("report_event_sales").select("*").order("event_date", { ascending: false }),
    supabase.from("report_monthly_sales").select("*").order("sales_month", { ascending: false }),
    supabase.from("report_favorite_model_sales").select("*").order("total_amount", { ascending: false }),
  ]);

  return (
    <PageShell title="集計">
      <div className="mb-4">
        <Link className="text-sm font-medium underline" href="/reports/stock-recommendations">
          在庫目安表示へ
        </Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ReportTable title="モデル別売上" rows={modelSales ?? []} nameKey="model_name" valueKey="total_amount" />
        <ReportTable title="推し別売上" rows={favoriteSales ?? []} nameKey="model_name" valueKey="total_amount" />
        <ReportTable title="顧客別購入額" rows={customerPurchases ?? []} nameKey="customer_name" valueKey="total_amount" />
        <ReportTable title="商品別販売数" rows={productSales ?? []} nameKey="product_name" valueKey="quantity_sold" />
        <Card>
          <CardHeader>
            <CardTitle>イベント別売上</CardTitle>
          </CardHeader>
          <Table>
            <thead>
              <tr>
                <Th>イベント</Th>
                <Th>日付</Th>
                <Th>売上</Th>
              </tr>
            </thead>
            <tbody>
              {(eventSales ?? []).map((row) => (
                <tr key={row.event_id}>
                  <Td>{row.event_name}</Td>
                  <Td>{formatDate(row.event_date)}</Td>
                  <Td>{formatCurrency(row.total_amount)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>月別売上</CardTitle>
          </CardHeader>
          <Table>
            <thead>
              <tr>
                <Th>月</Th>
                <Th>件数</Th>
                <Th>売上</Th>
              </tr>
            </thead>
            <tbody>
              {(monthlySales ?? []).map((row) => (
                <tr key={row.sales_month}>
                  <Td>{formatDate(row.sales_month)}</Td>
                  <Td>{row.sale_count}</Td>
                  <Td>{formatCurrency(row.total_amount)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </PageShell>
  );
}

function ReportTable({
  title,
  rows,
  nameKey,
  valueKey,
}: {
  title: string;
  rows: Record<string, string | number | null>[];
  nameKey: string;
  valueKey: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <Table>
        <thead>
          <tr>
            <Th>名前</Th>
            <Th>値</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${title}-${index}`}>
              <Td>{row[nameKey] ?? "-"}</Td>
              <Td>{valueKey.includes("amount") ? formatCurrency(Number(row[valueKey] ?? 0)) : row[valueKey]}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}
