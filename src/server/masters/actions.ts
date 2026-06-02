"use server";

import { revalidatePath } from "next/cache";
import { requireRole, requireUser, normalizeLoginId, isValidLoginId } from "@/lib/auth";
import { can } from "@/lib/roles";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { Permission } from "@/lib/types";

function value(formData: FormData, key: string) {
  const formValue = formData.get(key);
  return typeof formValue === "string" && formValue.trim() !== "" ? formValue.trim() : null;
}

function intValue(formData: FormData, key: string, fallback = 0) {
  const rawValue = value(formData, key);
  return rawValue ? Number.parseInt(rawValue, 10) : fallback;
}

async function requirePermission(permission: Permission) {
  const user = await requireUser();
  if (!can(user.role, permission)) {
    throw new Error("権限がありません。");
  }
  return user;
}

export async function createUser(formData: FormData) {
  await requireRole(["admin"]);
  const loginId = normalizeLoginId(String(formData.get("login_id") ?? ""));
  if (!isValidLoginId(loginId)) {
    throw new Error("ログインIDは3-50文字の英数字、ハイフン、アンダースコアで入力してください。");
  }

  await getSupabaseAdmin().from("users").insert({
    name: value(formData, "name"),
    role: value(formData, "role"),
    login_id: loginId,
    status: value(formData, "status") ?? "active",
  });
  revalidatePath("/users");
}

export async function createModel(formData: FormData) {
  await requirePermission("manageModels");
  await getSupabaseAdmin().from("models").insert({
    name: value(formData, "name"),
    group_name: value(formData, "group_name"),
    status: value(formData, "status") ?? "active",
    memo: value(formData, "memo"),
    sort_order: intValue(formData, "sort_order"),
  });
  revalidatePath("/models");
}

export async function createCustomer(formData: FormData) {
  await requirePermission("editCustomers");
  const supabase = getSupabaseAdmin();
  const { data: customer, error } = await supabase
    .from("customers")
    .insert({
      name: value(formData, "name"),
      group_name: value(formData, "group_name"),
      memo: value(formData, "memo"),
      caution_note: value(formData, "caution_note"),
      status: value(formData, "status") ?? "active",
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  const modelId = value(formData, "model_id");
  if (modelId) {
    await supabase.from("customer_favorite_models").insert({
      customer_id: customer.id,
      model_id: modelId,
      priority: 1,
    });
  }

  revalidatePath("/customers");
}

export async function createProduct(formData: FormData) {
  await requirePermission("manageProducts");
  await getSupabaseAdmin().from("products").insert({
    name: value(formData, "name"),
    category: value(formData, "category"),
    default_price: intValue(formData, "default_price"),
    cost: intValue(formData, "cost"),
    stock_managed: formData.get("stock_managed") === "on",
    status: value(formData, "status") ?? "active",
  });
  revalidatePath("/products");
}

export async function createBenefit(formData: FormData) {
  await requirePermission("manageBenefits");
  await getSupabaseAdmin().from("benefits").insert({
    name: value(formData, "name"),
    category: value(formData, "category"),
    description: value(formData, "description"),
    status: value(formData, "status") ?? "active",
  });
  revalidatePath("/benefits");
}

export async function createEvent(formData: FormData) {
  await requirePermission("manageEvents");
  await getSupabaseAdmin().from("events").insert({
    name: value(formData, "name"),
    event_date: value(formData, "event_date"),
    status: value(formData, "status") ?? "draft",
    memo: value(formData, "memo"),
  });
  revalidatePath("/events");
}

export async function addEventModel(formData: FormData) {
  await requirePermission("manageEvents");
  await getSupabaseAdmin().from("event_models").insert({
    event_id: value(formData, "event_id"),
    model_id: value(formData, "model_id"),
  });
  revalidatePath("/events");
}

export async function addEventProduct(formData: FormData) {
  await requirePermission("manageEvents");
  await getSupabaseAdmin().from("event_products").upsert(
    {
      event_id: value(formData, "event_id"),
      product_id: value(formData, "product_id"),
      event_price: intValue(formData, "event_price"),
    },
    { onConflict: "event_id,product_id" },
  );
  revalidatePath("/events");
}

export async function createInventoryMovement(formData: FormData) {
  const user = await requirePermission("manageInventory");
  await getSupabaseAdmin().rpc("register_inventory_movement", {
    p_event_id: value(formData, "event_id"),
    p_product_id: value(formData, "product_id"),
    p_model_id: value(formData, "model_id"),
    p_movement_type: value(formData, "movement_type") ?? "initial",
    p_quantity: intValue(formData, "quantity"),
    p_memo: value(formData, "memo"),
    p_created_by: user.id,
  });
  revalidatePath("/inventory");
}

export async function grantBenefit(formData: FormData) {
  const user = await requirePermission("grantBenefits");
  await getSupabaseAdmin().from("customer_benefit_histories").insert({
    customer_id: value(formData, "customer_id"),
    event_id: value(formData, "event_id"),
    model_id: value(formData, "model_id"),
    benefit_id: value(formData, "benefit_id"),
    status: "pending",
    granted_by: user.id,
    memo: value(formData, "memo"),
  });
  revalidatePath("/benefits");
  revalidatePath("/customers");
}
