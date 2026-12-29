import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { createUser, updateUser } from "@/app/(admin)/actions";
import { ActionForm, F, Sel } from "@/components/admin/form";
import { Badge, PageHead, Panel } from "@/components/admin/ui";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { ROLES } from "@/lib/permissions";
export const metadata: Metadata = { title: "Users and roles" };
const CAN: Record<string, string> = { admin: "Everything, including users, settings and the audit log.", manager: "All leads, quotations with costs and margins, bookings and reports.", sales: "Their own and unassigned leads, and quotations without supplier costs.", editor: "Website content, photos, text and analytics. No customer data.", operations: "Leads (read only), quotations without costs, and bookings." };
export default async function Page() {
  await requireStaff("users:write");
  const rows = await (await getDb()).select({ id: users.id, name: users.name, email: users.email, role: users.role, active: users.active }).from(users).orderBy(asc(users.name));
  return (<><PageHead title="Users and roles" /><div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]"><ul className="space-y-4">{rows.map((u) => <li key={u.id} className="border border-line bg-white p-5"><div className="flex flex-wrap justify-between gap-2"><div><h2 className="text-lg font-semibold">{u.name}</h2><p className="text-soft">{u.email}</p></div><Badge s={u.active ? "on" : "off"}>{u.active ? "Active" : "Blocked"}</Badge></div><ActionForm action={updateUser.bind(null, u.id)} className="mt-4 grid items-end gap-4 sm:grid-cols-2"><F label="Role"><Sel name="role" value={u.role} options={ROLES} /></F><label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="active" defaultChecked={u.active} className="size-5 accent-green" />Can sign in</label></ActionForm><ActionForm action={updateUser.bind(null, u.id)} label="Reset password" line><input type="hidden" name="do" value="reset" /></ActionForm></li>)}</ul>
    <div className="space-y-6"><Panel title="Add a person"><ActionForm action={createUser} label="Create" className="grid gap-4"><F label="Name"><input name="name" required className="input min-h-11" /></F><F label="Email"><input name="email" type="email" required className="input min-h-11" /></F><F label="Role"><Sel name="role" value="sales" options={ROLES} /></F></ActionForm></Panel><Panel title="What each role can do"><dl className="space-y-3">{Object.entries(ROLES).map(([k, v]) => <div key={k}><dt className="font-semibold">{v}</dt><dd className="text-soft">{CAN[k]}</dd></div>)}</dl></Panel></div></div></>);
}
