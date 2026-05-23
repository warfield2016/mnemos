/**
 * Arkiv client configuration and project-scoped attribute helpers.
 *
 * Mnemos uses two clients:
 *   - publicClient: read-only, anonymous queries (browser-safe, no key needed)
 *   - walletClient: write operations signed with the user's in-browser private key
 *
 * Every entity Mnemos writes carries a PROJECT_ATTRIBUTE so queries scoped with
 * eq('app', PROJECT_ATTRIBUTE) only return our entities from the shared Arkiv
 * ledger. PROJECT_ATTRIBUTE is the only project-namespace mechanism Arkiv
 * provides — there are no separate databases.
 */

import {
  createPublicClient,
  createWalletClient,
  http,
  type Hex,
} from "@arkiv-network/sdk";
import { braga } from "@arkiv-network/sdk/chains";
import { privateKeyToAccount } from "@arkiv-network/sdk/accounts";

export const PROJECT_ATTRIBUTE = "app";
export const PROJECT_ATTRIBUTE_VALUE = "mnemos:v1";

export const CHAIN = braga;
export const FAUCET_URL = "https://braga.hoodi.arkiv.network/faucet/";
export const EXPLORER_URL = "https://explorer.braga.hoodi.arkiv.network";

export function explorerEntityUrl(entityKey: Hex): string {
  return `${EXPLORER_URL}/entity/${entityKey}`;
}

export function explorerTxUrl(txHash: string): string {
  return `${EXPLORER_URL}/tx/${txHash}`;
}

export function explorerAddressUrl(address: Hex): string {
  return `${EXPLORER_URL}/address/${address}`;
}

let _publicClient: ReturnType<typeof createPublicClient> | null = null;

export function getPublicClient() {
  if (_publicClient) return _publicClient;
  _publicClient = createPublicClient({
    chain: braga,
    transport: http(),
  });
  return _publicClient;
}

export function getWalletClient(privateKey: Hex) {
  const account = privateKeyToAccount(privateKey);
  return createWalletClient({
    chain: braga,
    transport: http(),
    account,
  });
}

export type WalletClient = ReturnType<typeof getWalletClient>;
export type PublicClient = ReturnType<typeof getPublicClient>;
