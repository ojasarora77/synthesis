import { GmxSdk } from "@gmx-io/sdk";
import { createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { arbitrum } from "viem/chains";
import type { RuntimeConfig } from "./types";

export function createSdk(config: RuntimeConfig) {
  const privateKey = process.env.PRIVATE_KEY as `0x${string}`;
  const account = privateKeyToAccount(privateKey);

  const walletClient = createWalletClient({
    account,
    chain: arbitrum,
    transport: http(config.rpcUrl),
  });

  const sdk = new GmxSdk({
    chainId: 42161,
    rpcUrl: config.rpcUrl,
    oracleUrl: config.oracleUrl,
    subsquidUrl: config.subsquidUrl,
    account: account.address,
    walletClient,
    settings: {
      uiFeeReceiverAccount: config.uiFeeReceiver,
    },
  });

  return { sdk, account };
}
