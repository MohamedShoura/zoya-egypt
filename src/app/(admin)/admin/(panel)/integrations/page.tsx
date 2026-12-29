import type { Metadata } from "next";
import { Badge, PageHead, Table } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { listIntegrations } from "@/lib/integrations/registry";
export const metadata: Metadata = { title: "Integrations" };
export default async function Page() {
  await requireStaff("settings:write");
  const all = listIntegrations(), groups = [...new Set(all.map((i) => i.group))];
  return (<><PageHead title="Integrations" text="Status is read from this server's settings. “Configured” means the keys are present; it doesn't prove that the provider accepted them. Keys are set on the server and never shown here." />{groups.map((g) => <section key={g} className="mb-8"><h2 className="mb-3 text-lg font-semibold">{g}</h2><Table head={["Service", "Status", "What it does", "What it needs"]} empty="" rows={all.filter((i) => i.group === g).map((i) => ({ key: i.key, cells: [<strong key="a" className="font-semibold">{i.name}</strong>, <Badge key="b" s={i.status}>{i.status}</Badge>, i.does, i.needs] }))} /></section>)}</>);
}
