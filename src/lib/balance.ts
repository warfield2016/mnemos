/**
 * Lightweight wrapper around publicClient.getBalance — exposed separately so
 * the wallet panel can show a live GLM balance without importing the whole
 * entity layer.
 */

import { formatEther, type Hex } from "viem";
import { getPublicClient } from "./arkiv";

export async function getBalanceGlm(address: Hex): Promise<string> {
  const client = getPublicClient();
  const wei = await client.getBalance({ address });
  return formatEther(wei);
}
