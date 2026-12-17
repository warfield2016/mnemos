// Arkiv clients and links. publicClient reads anonymously; walletClient signs
// with the user's in-browser key.

import { createPublicClient, createWalletClient } from "@arkiv-network/sdk";
import { rabdi } from "@arkiv-network/sdk/chains";
import { http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";

export { PROJECT_ATTRIBUTE, PROJECT_ATTRIBUTE_VALUE } from "./schema";

// "" means the public endpoint, which needs no access key.
export const CHAIN = rabdi({ accessKey: "" });
export const FAUCET_URL = "https://hub.arkiv.network/faucet";
export const EXPLORER_URL = CHAIN.blockExplorers.default.url;

export const explorerEntityUrl = (entityKey: Hex) =>
  `${EXPLORER_URL}/entity/${entityKey}`;
export const explorerTxUrl = (txHash: string) =>
  `${EXPLORER_URL}/tx/${txHash}`;
export const explorerAddressUrl = (address: Hex) =>
  `${EXPLORER_URL}/address/${address}`;

const newPublicClient = () =>
  createPublicClient({ chain: CHAIN, transport: http() });
let _publicClient: ReturnType<typeof newPublicClient> | null = null;

export function getPublicClient() {
  return (_publicClient ??= newPublicClient());
}

export function getWalletClient(privateKey: Hex) {
  return createWalletClient({
    chain: CHAIN,
    transport: http(),
    account: privateKeyToAccount(privateKey),
  });
}
