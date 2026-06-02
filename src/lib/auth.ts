import { cache } from "react";
import { redirect } from "next/navigation";
import { getSessionTokenFromCookie, hashSessionToken } from "@/lib/session";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { AppUser } from "@/lib/types";

export function normalizeLoginId(value: string) {
  return value.trim().toLowerCase();
}

export function isValidLoginId(value: string) {
  return /^[a-z0-9_-]{3,50}$/.test(value);
}

export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  const token = await getSessionTokenFromCookie();
  if (!token) return null;

  const tokenHash = hashSessionToken(token);
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("sessions")
    .select("expires_at, users(id, name, role, login_id, status, last_login_at)")
    .eq("token_hash", tokenHash)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (error || !data || !data.users) return null;

  const user = Array.isArray(data.users) ? data.users[0] : data.users;
  if (!user || user.status !== "active") return null;

  return user as AppUser;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(roles: AppUser["role"][]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/dashboard");
  return user;
}
