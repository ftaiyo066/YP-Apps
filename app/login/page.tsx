import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>モデル事務所管理</CardTitle>
          <p className="text-sm text-slate-500">ログインIDのみでログインします。</p>
        </CardHeader>
        <LoginForm />
      </Card>
    </main>
  );
}
