import { PageShell } from "@/components/page-shell";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export default async function StockRecommendationsPage() {
  await requireUser();
  const { data: rows } = await getSupabaseAdmin()
    .from("report_stock_recommendations")
    .select("*")
    .order("shortage_quantity", { ascending: false });

  return (
    <PageShell title="在庫目安">
      <Card>
        <CardHeader>
          <CardTitle>在庫目安表示</CardTitle>
          <p className="text-sm text-slate-500">推奨在庫 = 過去3回平均販売数 × 1.2</p>
        </CardHeader>
        <Table>
          <thead>
            <tr>
              <Th>商品</Th>
              <Th>モデル</Th>
              <Th>前回販売数</Th>
              <Th>過去3回平均</Th>
              <Th>最大販売数</Th>
              <Th>現在在庫</Th>
              <Th>推奨在庫</Th>
              <Th>不足見込み</Th>
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).map((row) => (
              <tr key={`${row.product_id}-${row.model_id}`}>
                <Td>{row.product_name}</Td>
                <Td>{row.model_name}</Td>
                <Td>{row.previous_sold_quantity}</Td>
                <Td>{row.average_last_three_quantity}</Td>
                <Td>{row.max_last_three_quantity}</Td>
                <Td>{row.current_quantity}</Td>
                <Td>{row.recommended_quantity}</Td>
                <Td>{row.shortage_quantity}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </PageShell>
  );
}
