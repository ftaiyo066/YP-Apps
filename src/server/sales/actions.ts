"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { canOverrideInventory } from "@/lib/roles";
import { getSupabaseAdmin } from "@/lib/supabase";

function textValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

export async function createSale(formData: FormData) {
  const user = await requireUser();
  const supabase = getSupabaseAdmin();
  const eventId = textValue(formData, "event_id");
  const customerId = textValue(formData, "customer_id");
  const favoriteModelId = textValue(formData, "favorite_model_id");
  const inventoryModelId = textValue(formData, "inventory_model_id");
  const memo = textValue(formData, "memo");
  const productIds = formData.getAll("product_id").map(String);
  const quantities = formData.getAll("quantity").map(String);
  const benefitIds = formData.getAll("benefit_ids").map(String).filter(Boolean);
  const allowInventoryOverride =
    formData.get("allow_inventory_override") === "on" && canOverrideInventory(user.role);

  if (!eventId || !customerId || !favoriteModelId) {
    throw new Error("イベント、顧客、推しモデルを選択してください。");
  }

  const selectedRows = productIds
    .map((productId, index) => ({
      productId,
      quantity: Number.parseInt(quantities[index] ?? "0", 10),
    }))
    .filter((row) => row.productId && row.quantity > 0);

  if (selectedRows.length === 0) {
    throw new Error("商品を1件以上入力してください。");
  }

  const { data: prices, error: priceError } = await supabase
    .from("event_products")
    .select("product_id, event_price")
    .eq("event_id", eventId)
    .in(
      "product_id",
      selectedRows.map((row) => row.productId),
    );

  if (priceError) throw new Error(priceError.message);

  const priceMap = new Map((prices ?? []).map((row) => [row.product_id, row.event_price]));
  const items = selectedRows.map((row) => {
    const unitPrice = priceMap.get(row.productId);
    if (unitPrice === undefined) {
      throw new Error("イベント対象外の商品が含まれています。");
    }

    return {
      product_id: row.productId,
      model_id: inventoryModelId,
      quantity: row.quantity,
      unit_price: unitPrice,
    };
  });

  const { error } = await supabase.rpc("create_sale_with_items", {
    p_event_id: eventId,
    p_customer_id: customerId,
    p_favorite_model_id: favoriteModelId,
    p_seller_user_id: user.id,
    p_items: items,
    p_benefit_ids: benefitIds,
    p_memo: memo,
    p_allow_inventory_override: allowInventoryOverride,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/sales/new");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
  redirect(`/sales/new?event_id=${eventId}&saved=1`);
}
