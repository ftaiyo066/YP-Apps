"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/server/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="login_id">
          ログインID
        </label>
        <Input
          id="login_id"
          name="login_id"
          autoComplete="username"
          placeholder="例: staff-riku-72"
          required
        />
      </div>
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <Button className="w-full" disabled={pending} type="submit">
        ログイン
      </Button>
    </form>
  );
}
