import type { GmxSdk } from "@gmx-io/sdk";
import type { Address } from "viem";
import { ensureGmxTokenApprovals } from "./approvals";
import { ARBITRUM_GMX } from "./gmxContracts";
import type { MarketContext, RuntimeConfig, Signal } from "./types";

export async function executeEntry(params: {
  sdk: GmxSdk;
  config: RuntimeConfig;
  context: MarketContext;
  signal: Signal;
  cycleId: string;
}): Promise<void> {
  const { sdk, config, context, signal, cycleId } = params;

  if (signal === "FLAT") return;

  if (config.executionMode === "paper") {
    console.log(`[${cycleId}] paper-mode: would place ${signal} entry`, {
      marketAddress: context.marketAddress,
      payAmount: config.payAmount.toString(),
      leverageBps: config.leverageBps.toString(),
      payToken: context.collateralTokenAddress,
    });
    return;
  }

  await ensureGmxTokenApprovals(sdk, [
    context.collateralTokenAddress as Address,
    ARBITRUM_GMX.WETH,
  ]);

  const orderParams = {
    payAmount: config.payAmount,
    marketAddress: context.marketAddress,
    payTokenAddress: context.collateralTokenAddress,
    collateralTokenAddress: context.collateralTokenAddress,
    allowedSlippageBps: config.allowedSlippageBps,
    leverage: config.leverageBps,
    skipSimulation: config.skipOrderSimulation,
  };

  if (signal === "LONG") {
    await sdk.orders.long(orderParams);
  } else {
    await sdk.orders.short(orderParams);
  }

  console.log(`[${cycleId}] live order submitted`, {
    signal,
    marketAddress: context.marketAddress,
    payAmount: config.payAmount.toString(),
    leverageBps: config.leverageBps.toString(),
  });
}
