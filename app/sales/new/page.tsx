import { SalesEntryForm } from "@/components/sales-entry-form";
import { PageShell } from "@/components/page-shell";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { canOverrideInventory } from "@/lib/roles";
import { getSupabaseAdmin } from "@/lib/supabase";

export default async function NewSalePage({
  searchParams,
}: {
  searchParams: Promise<{ event_id?: string; saved?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const supabase = getSupabaseAdmin();
  const [{ data: events }, { data: customers }, { data: models }, { data: eventProducts }, { data: benefits }] =
    await Promise.all([
      supabase
        .from("events")
        .select("id, name, event_date")
        .in("status", ["active", "draft"])
        .order("event_date", { ascending: false }),
      supabase
        .from("customers")
        .select("id, name, group_name, customer_favorite_models(model_id)")
        .eq("status", "active")
        .order("created_at", { ascending: false }),
      supabase.from("models").select("id, name").eq("status", "active").order("sort_order"),
      supabase
        .from("event_products")
        .select("event_id, product_id, event_price, products(id, name)")
        .order("created_at", { ascending: false }),
      supabase.from("benefits").select("id, name").eq("status", "active").order("name"),
    ]);

  return (
    <PageShell title="売上入力">
      {params.saved ? (
        <Card className="mb-4 border-green-200 bg-green-50 text-sm text-green-800">
          売上を登録しました。同じイベントで続けて入力できます。
        </Card>
      ) : null}
      <SalesEntryForm
        events={events ?? []}
        customers={customers ?? []}
        models={models ?? []}
        eventProducts={eventProducts ?? []}
        benefits={benefits ?? []}
        defaultEventId={params.event_id}
        canOverrideInventory={canOverrideInventory(user.role)}
      />
    </PageShell>
  );
}
