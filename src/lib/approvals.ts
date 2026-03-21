import type { GmxSdk } from "@gmx-io/sdk";
import { arbitrum } from "viem/chains";
import { erc20Abi, maxUint256 } from "viem";
import type { Address } from "viem";
import { GMX_APPROVAL_SPENDERS } from "./gmxContracts";

function uniqLower(addresses: Address[]): Address[] {
  const seen = new Set<string>();
  const out: Address[] = [];
  for (const a of addresses) {
    const k = a.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(a);
  }
  return out;
}

/**
 * Ensures ERC20 allowance for GMX V2 routers/vaults the SDK may pull from.
 * Without this, multicall simulation often reverts with
 * "ERC20: transfer amount exceeds allowance" even when balance is sufficient.
 */
export async function ensureGmxTokenApprovals(
  sdk: GmxSdk,
  tokenAddresses: Address[]
): Promise<void> {
  const owner = sdk.account as Address;
  const publicClient = sdk.publicClient;
  const walletClient = sdk.walletClient;
  const signer = walletClient.account;
  if (!signer) {
    throw new Error("walletClient.account missing; cannot sign ERC20 approvals");
  }

  for (const token of uniqLower(tokenAddresses)) {
    for (const spender of GMX_APPROVAL_SPENDERS) {
      const allowance = await publicClient.readContract({
        address: token,
        abi: erc20Abi,
        functionName: "allowance",
        args: [owner, spender],
      });

      if (allowance >= maxUint256 - 1n) continue;

      const hash = await walletClient.writeContract({
        chain: arbitrum,
        account: signer,
        address: token,
        abi: erc20Abi,
        functionName: "approve",
        args: [spender, maxUint256],
      });

      await publicClient.waitForTransactionReceipt({ hash });
      console.log("[approvals] approved", {
        token,
        spender,
        hash,
      });
    }
  }
}
