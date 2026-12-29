import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { staffLogin } from "@/app/(admin)/actions";
import { ActionForm, F } from "@/components/admin/form";
import { Logo } from "@/components/site/marks";
import { getStaff } from "@/lib/auth";
export const metadata: Metadata = { title: "Sign in" };
export default async function Page() {
  if (await getStaff()) redirect("/admin");
  return <main className="grid min-h-dvh lg:grid-cols-2"><div className="hidden bg-night bg-[url(/media/giza.jpg)] bg-cover bg-center lg:block" /><div className="grid place-items-center p-6"><div className="w-full max-w-sm"><Logo className="h-10 w-auto text-green" /><h1 className="mt-9 text-2xl font-semibold">Control center</h1><p className="mb-6 mt-1 text-soft">For ZOYA staff.</p><ActionForm action={staffLogin} label="Sign in" className="space-y-4"><F label="Email"><input name="email" type="email" required autoComplete="username" className="input" /></F><F label="Password"><input name="password" type="password" required autoComplete="current-password" className="input" /></F></ActionForm></div></div></main>;
}
