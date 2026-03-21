import type { GmxSdk } from "@gmx-io/sdk";
import { executeEntry } from "./execution";
import { evaluateRisk } from "./risk";
import { getMarketsInfoQuiet } from "./sdkQuiet";
import { buildSignal } from "./strategy";
import type { MarketContext, RuntimeConfig, StrategyState } from "./types";

function resolveMarketContext(params: {
  marketsInfoData: Record<string, any>;
  tokensData: Record<string, any>;
  indexSymbol: string;
  collateralSymbol: string;
}): MarketContext {
  const { marketsInfoData, tokensData, indexSymbol, collateralSymbol } = params;

  const market = Object.values(marketsInfoData).find((m: any) => {
    const index = tokensData[m.indexTokenAddress];
    const short = tokensData[m.shortTokenAddress];
    return (
      !m?.isSpotOnly &&
      index?.symbol === indexSymbol &&
      short?.symbol === collateralSymbol
    );
  });

  if (!market) {
    throw new Error(
      `No perp market found for index=${indexSymbol} and collateral=${collateralSymbol}`
    );
  }

  return {
    marketAddress: market.marketTokenAddress,
    indexTokenAddress: market.indexTokenAddress,
    collateralTokenAddress: market.shortTokenAddress,
    indexSymbol,
    collateralSymbol,
  };
}

function dayKey(ts: number): string {
  return new Date(ts).toISOString().slice(0, 10);
}

export async function runLoop(sdk: GmxSdk, config: RuntimeConfig): Promise<void> {
  const state: StrategyState = { prices: [] };
  let cycle = 0;
  let tradeCountToday = 0;
  let tradeCountDay = dayKey(Date.now());
  let lastEntryTsMs: number | null = null;
  let liveTestConsumed = false;

  while (true) {
    cycle += 1;
    const cycleId = `cycle-${cycle}`;
    const now = Date.now();
    const today = dayKey(now);
    if (today !== tradeCountDay) {
      tradeCountDay = today;
      tradeCountToday = 0;
    }

    try {
      const { marketsInfoData, tokensData } = await getMarketsInfoQuiet(sdk);
      if (!marketsInfoData || !tokensData) {
        throw new Error("No market/token data from SDK");
      }

      const context = resolveMarketContext({
        marketsInfoData,
        tokensData,
        indexSymbol: config.marketSymbol,
        collateralSymbol: config.collateralSymbol,
      });

      const indexToken = tokensData[context.indexTokenAddress];
      const payToken = tokensData[context.collateralTokenAddress];
      if (!indexToken || !payToken) {
        throw new Error("Missing index or collateral token data");
      }

      const latestPrice = indexToken.prices.minPrice;
      const strategy = buildSignal(state, latestPrice, config);

      const useLiveTest =
        !liveTestConsumed &&
        config.liveTestOrder !== null &&
        (config.liveTestOrder === "LONG" || config.liveTestOrder === "SHORT");
      if (useLiveTest) liveTestConsumed = true;

      const activeSignal = useLiveTest ? config.liveTestOrder! : strategy.signal;
      const activeReason = useLiveTest
        ? `LIVE_TEST_ORDER one-shot (${config.liveTestOrder})`
        : strategy.reason;

      const positions = await sdk.positions.getPositionsInfo({
        marketsInfoData,
        tokensData,
        showPnlInLeverage: false,
      });

      const risk = evaluateRisk({
        config,
        payToken,
        positions,
        context,
        signal: activeSignal,
        nowMs: now,
        dailyTrades: tradeCountToday,
        lastEntryTsMs,
      });

      console.log(`[${cycleId}] snapshot`, {
        market: `${context.indexSymbol}/${context.collateralSymbol}`,
        signal: activeSignal,
        reason: activeReason,
        fastMa: Number(strategy.fastMa.toFixed(2)),
        slowMa: Number(strategy.slowMa.toFixed(2)),
        avgVolBps: Number(strategy.avgVolBps.toFixed(2)),
        openPositions: Object.keys(positions).length,
        riskDecision: risk.decision,
        riskReason: risk.reason,
      });

      if (risk.decision === "ALLOW") {
        await executeEntry({
          sdk,
          config,
          context,
          signal: activeSignal,
          cycleId,
        });
        tradeCountToday += 1;
        lastEntryTsMs = now;
      }
    } catch (err) {
      console.error(`[${cycleId}] runtime error`, err);
    }

    if (config.runOnce) {
      console.log(`[${cycleId}] runOnce=true, stopping loop`);
      return;
    }

    await new Promise((resolve) =>
      setTimeout(resolve, config.pollIntervalSec * 1000)
    );
  }
}
