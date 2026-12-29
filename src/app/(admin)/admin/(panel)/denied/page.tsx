import Link from "next/link";
import { PageHead } from "@/components/admin/ui";
export default function Page() { return <><PageHead title="You don't have access to this" text="Your role doesn't include this page. An administrator can change that under Users and roles." /><Link href="/admin" className="btn btn-primary">Go back to work</Link></>; }
