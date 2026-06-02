import Link from "next/link";
import { logout } from "@/server/auth/actions";

const navItems = [
  ["ダッシュボード", "/dashboard"],
  ["売上入力", "/sales/new"],
  ["顧客", "/customers"],
  ["モデル", "/models"],
  ["商品", "/products"],
  ["特典", "/benefits"],
  ["イベント", "/events"],
  ["在庫", "/inventory"],
  ["集計", "/reports"],
  ["ユーザー", "/users"],
] as const;

export function PageShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Link href="/dashboard" className="text-lg font-bold">
              モデル事務所管理
            </Link>
            <p className="text-sm text-slate-500">{title}</p>
          </div>
          <form action={logout}>
            <button className="rounded-md border border-slate-300 px-3 py-2 text-sm" type="submit">
              ログアウト
            </button>
          </form>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 pb-3 text-sm">
          {navItems.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="whitespace-nowrap rounded-full bg-slate-100 px-3 py-1.5 text-slate-700"
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  );
}
