import type { Metadata } from "next";
import { changePassword } from "@/app/(admin)/actions";
import { ActionForm, F } from "@/components/admin/form";
import { PageHead, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
export const metadata: Metadata = { title: "My password" };
export default async function Page() { const me = await requireStaff(); return (<><PageHead title="My password" text={me.email} /><Panel className="max-w-md"><ActionForm action={changePassword} label="Change password" className="grid gap-4"><F label="Current password"><input type="password" name="current" required autoComplete="current-password" className="input" /></F><F label="New password" hint="At least 12 characters"><input type="password" name="next" required minLength={12} autoComplete="new-password" className="input" /></F></ActionForm></Panel></>); }
