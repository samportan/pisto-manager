import { createClient } from "../client";

export type NewCashCount = {
  organization_id: string;
  user_id: string;
  cash_amount: number;
  bank_amount: number;
};

/** Records what the owner counted right now; the database stamps the time. */
export async function createCashCount(count: NewCashCount): Promise<void> {
  const { error } = await createClient().from("cash_counts").insert(count);
  if (error) throw error;
}
