// getBalance wrapper, kept separate so the wallet panel doesn't pull entities.ts.

import { formatEther, type Hex } from "viem";
import { getPublicClient } from "./arkiv";

export async function getBalanceGlm(address: Hex): Promise<string> {
  const client = getPublicClient();
  const wei = await client.getBalance({ address });
  return formatEther(wei);
}
