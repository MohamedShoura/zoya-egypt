/**
 * Contract every hotel or flight supplier must implement before the search can show live results.
 * No adapter is registered: ZOYA has not supplied contracts, credentials or API documentation.
 * Add one file per provider, written from its official documentation, then list it in SUPPLIERS.
 */
export type SearchQuery = { kind: "hotel" | "flight"; from?: string; to: string; start: string; end?: string; adults: number; childAges: number[]; rooms: number; currency: string };
export type LiveOffer = { supplier: string; reference: string; title: string; total: number; currency: string; refundable: boolean | null; expiresAt: string };
export interface SupplierAdapter {
  key: string;
  isReady(): boolean;
  search(q: SearchQuery, signal: AbortSignal): Promise<LiveOffer[]>;
  /** Re-price immediately before anything is promised to a customer. */
  verify(reference: string): Promise<LiveOffer>;
}
export const SUPPLIERS: SupplierAdapter[] = [];
export const liveSearchReady = () => SUPPLIERS.some((s) => s.isReady());
