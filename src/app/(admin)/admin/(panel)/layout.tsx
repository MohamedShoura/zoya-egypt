import { count, eq } from "drizzle-orm";
import Link from "next/link";
import type { ReactNode } from "react";
import { staffLogout } from "@/app/(admin)/actions";
import { SideNav } from "@/components/admin/side-nav";
import { Logo } from "@/components/site/marks";
import { getDb } from "@/db";
import { leads } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { EDITOR, CONTENT_TYPES } from "@/lib/content-types";
import { can, ROLES, type Permission, type Role } from "@/lib/permissions";
export default async function Layout({ children }: { children: ReactNode }) {
  const me = await requireStaff();
  const [{ n: demo }] = await (await getDb()).select({ n: count() }).from(leads).where(eq(leads.isDemo, true));
  const groups: [string, [string, string, Permission][]][] = [
    ["Business", [["/admin", "Dashboard", "dashboard:read"], ["/admin/leads", "Leads", "leads:read"], ["/admin/customers", "Customers", "leads:read"], ["/admin/quotes", "Quotations", "quotes:read"], ["/admin/bookings", "Bookings", "bookings:read"], ["/admin/corporate", "Corporate and B2B", "leads:read"], ["/admin/analytics", "Marketing analytics", "analytics:read"]]],
    ["Website", [...CONTENT_TYPES.map((t): [string, string, Permission] => [`/admin/content/${t}`, EDITOR[t].plural, "content:read"]), ["/admin/media", "Photos", "content:read"], ["/admin/translations", "Translations", "content:read"], ["/admin/services", "Service activation", "content:read"]]],
    ["System", [["/admin/settings", "Site settings", "content:write"], ["/admin/users", "Users and roles", "users:write"], ["/admin/integrations", "Integrations", "settings:write"], ["/admin/audit", "Audit log", "audit:read"], ["/admin/profile", "My password", "" as Permission]]],
  ];
  return (
    <div className="lg:grid lg:grid-cols-[15.5rem_1fr]">
      <a href="#main" className="btn btn-primary fixed start-4 top-3 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
      <aside className="on-dark no-print bg-night text-white lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto">
        <SideNav head={<Link href="/admin" aria-label="Control center home"><Logo className="h-7 w-auto" /></Link>} groups={groups.map(([g, l]) => ({ g, links: l.filter((x) => !x[2] || can(me.role, x[2])).map(([href, label]) => ({ href, label })) })).filter((g) => g.links.length)}>
          <div className="border-t border-white/20 px-5 py-4 text-[.95rem]"><p className="font-semibold">{me.name}</p><p className="text-[#c3d4db]">{ROLES[me.role as Role]}</p><div className="mt-2 flex gap-5"><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/en" target="_blank">View site</Link><form action={staffLogout}><button className="min-h-11 underline underline-offset-4">Sign out</button></form></div></div>
        </SideNav>
      </aside>
      <main id="main" className="min-w-0 p-5 sm:p-8">{demo > 0 && <p className="mb-6 border-s-4 border-[#b97a00] bg-[#fdf1d6] px-4 py-3 text-[#523700]"><strong className="font-semibold">Demo data is loaded.</strong> {demo} invented leads are included in every number here. Remove them with <code>npm run demo:clear</code>.</p>}{children}</main>
    </div>
  );
}
