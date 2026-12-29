import "server-only";
import { getDb } from "@/db";
import { audit } from "@/db/schema";
export async function record(actor: { id?: string; name: string }, action: string, entity: string, entityId?: string | null, meta: Record<string, unknown> = {}) {
  await (await getDb()).insert(audit).values({ userId: actor.id ?? null, actor: actor.name, action, entity, entityId: entityId ?? null, meta });
}
