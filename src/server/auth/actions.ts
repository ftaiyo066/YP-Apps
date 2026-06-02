"use server";

import { redirect } from "next/navigation";
import {
  clearSessionCookie,
  generateSessionToken,
  getSessionExpiresAt,
  getSessionTokenFromCookie,
  hashSessionToken,
  setSessionCookie,
} from "@/lib/session";
import { getSupabaseAdmin } from "@/lib/supabase";
import { isValidLoginId, normalizeLoginId } from "@/lib/auth";

const LOGIN_ERROR = "ログインIDが正しくないか、利用停止されています。";

export type LoginState = {
  error?: string;
};

export async function login(_: LoginState, formData: FormData): Promise<LoginState> {
  const loginId = normalizeLoginId(String(formData.get("login_id") ?? ""));

  if (!isValidLoginId(loginId)) {
    return { error: LOGIN_ERROR };
  }

  const supabase = getSupabaseAdmin();
  const { data: user, error } = await supabase
    .from("users")
    .select("id, status")
    .eq("login_id", loginId)
    .maybeSingle();

  if (error || !user || user.status !== "active") {
    return { error: LOGIN_ERROR };
  }

  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = getSessionExpiresAt();

  const { error: sessionError } = await supabase.from("sessions").insert({
    user_id: user.id,
    token_hash: tokenHash,
    expires_at: expiresAt,
  });

  if (sessionError) {
    return { error: LOGIN_ERROR };
  }

  await supabase
    .from("users")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", user.id);

  await setSessionCookie(token);
  redirect("/dashboard");
}

export async function logout() {
  const token = await getSessionTokenFromCookie();
  const supabase = getSupabaseAdmin();

  if (token) {
    await supabase.from("sessions").delete().eq("token_hash", hashSessionToken(token));
  }

  await clearSessionCookie();
  redirect("/login");
}
