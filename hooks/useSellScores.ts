"use client";

import * as React from "react";

import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { useProductInsightsAgg } from "@/hooks/useBusinessAnalytics";
import { useUnsoldMovements } from "@/hooks/useHouseUse";
import type { Product } from "@/lib/db/products";
import { unsoldCostByProduct } from "@/lib/quick-sell";

export type SellScores = {
  sold: ReadonlyMap<string, number>;
  unsold: ReadonlyMap<string, number>;
};

/** Without a saved order, how long the counter waits for one before opening by name. */
const MAX_WAIT_MS = 1200;
const EMPTY: SellScores = { sold: new Map(), unsold: new Map() };

const storageKey = (orgId: string) => `pisto:sell-order:${orgId}`;

function readSaved(orgId: string | null): SellScores | null {
  if (!orgId || typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(storageKey(orgId));
    if (!raw) return null;
    const saved = JSON.parse(raw) as { sold: [string, number][]; unsold: [string, number][] };
    return { sold: new Map(saved.sold), unsold: new Map(saved.unsold) };
  } catch {
    return null;
  }
}

/**
 * What sells most goes first. The last known order opens the screen at once and
 * the new one is kept for next time, so selling never waits for a ranking.
 */
export function useSellScores(products: Product[]): SellScores | null {
  const { activeOrgId } = useActiveOrganization();
  const sold = useProductInsightsAgg("last_30_days");
  const unsold = useUnsoldMovements(true);
  const saved = React.useMemo(() => readSaved(activeOrgId), [activeOrgId]);
  const [waited, setWaited] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => setWaited(true), MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  const fresh = React.useMemo<SellScores | null>(() => {
    if (!sold.data || unsold.isLoading || products.length === 0) return null;
    return {
      sold: new Map(sold.data.ranking.map((r) => [r.productId, r.unitsSold])),
      unsold: unsoldCostByProduct(unsold.movements, products),
    };
  }, [products, sold.data, unsold.isLoading, unsold.movements]);

  React.useEffect(() => {
    if (!fresh || !activeOrgId) return;
    try {
      localStorage.setItem(
        storageKey(activeOrgId),
        JSON.stringify({ sold: [...fresh.sold], unsold: [...fresh.unsold] })
      );
    } catch {
      // Private browsing or a full phone: only the order is lost.
    }
  }, [activeOrgId, fresh]);

  return saved ?? fresh ?? (waited ? EMPTY : null);
}
