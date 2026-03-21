import type { MarketContext, PositionInfoLite, RiskInput, RiskResult, TokenDataLite } from "./types";
import { listPositions } from "./types";

const BPS = 10_000n;

function pow10(n: number): bigint {
  return 10n ** BigInt(n);
}

function toUsd(amount: bigint, token: TokenDataLite): bigint {
  return (amount * token.prices.minPrice) / pow10(token.decimals);
}

function openPositionsForMarket(
  positions: PositionInfoLite[],
  context: MarketContext
): PositionInfoLite[] {
  return positions.filter((p) => p.marketAddress === context.marketAddress);
}

export function evaluateRisk(input: RiskInput): RiskResult {
  const positions = listPositions(input.positions);
  const marketPositions = openPositionsForMarket(positions, input.context);
  const now = input.nowMs;

  const collateralUsd = toUsd(input.config.payAmount, input.payToken);
  const notionalUsd = (collateralUsd * input.config.leverageBps) / BPS;
  const estimatedRiskUsd = (notionalUsd * BigInt(input.config.stopLossBps)) / BPS;
  const riskCapUsd =
    (input.config.equityUsd * 10n ** 30n * BigInt(input.config.maxRiskBpsPerTrade)) /
    BPS;

  if (input.signal === "FLAT") {
    return {
      decision: "DENY",
      reason: "No trade signal",
      estimatedRiskUsd,
      riskCapUsd,
      notionalUsd,
    };
  }

  if (input.config.killSwitch) {
    return {
      decision: "DENY",
      reason: "Kill switch is enabled",
      estimatedRiskUsd,
      riskCapUsd,
      notionalUsd,
    };
  }

  if (input.dailyTrades >= input.config.maxDailyTrades) {
    return {
      decision: "DENY",
      reason: "Daily trade limit reached",
      estimatedRiskUsd,
      riskCapUsd,
      notionalUsd,
    };
  }

  if (positions.length >= input.config.maxOpenPositions) {
    return {
      decision: "DENY",
      reason: "Global max open positions reached",
      estimatedRiskUsd,
      riskCapUsd,
      notionalUsd,
    };
  }

  if (
    input.lastEntryTsMs !== null &&
    now - input.lastEntryTsMs < input.config.cooldownSec * 1000
  ) {
    return {
      decision: "DENY",
      reason: "Cooldown active",
      estimatedRiskUsd,
      riskCapUsd,
      notionalUsd,
    };
  }

  if (estimatedRiskUsd > riskCapUsd) {
    return {
      decision: "DENY",
      reason: "Estimated per-trade risk exceeds configured cap",
      estimatedRiskUsd,
      riskCapUsd,
      notionalUsd,
    };
  }

  const sameDirectionExists = marketPositions.some((p) =>
    input.signal === "LONG" ? p.isLong : !p.isLong
  );
  if (sameDirectionExists) {
    return {
      decision: "DENY",
      reason: "Same-direction market position already exists",
      estimatedRiskUsd,
      riskCapUsd,
      notionalUsd,
    };
  }

  const oppositeExists = marketPositions.some((p) =>
    input.signal === "LONG" ? !p.isLong : p.isLong
  );
  if (oppositeExists) {
    return {
      decision: "DENY",
      reason: "Opposite position exists; manual/explicit close required before reversal",
      estimatedRiskUsd,
      riskCapUsd,
      notionalUsd,
    };
  }

  return {
    decision: "ALLOW",
    reason: "Risk checks passed",
    estimatedRiskUsd,
    riskCapUsd,
    notionalUsd,
  };
}
