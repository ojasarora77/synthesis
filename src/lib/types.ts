import type { GmxSdk } from "@gmx-io/sdk";

export type ExecutionMode = "paper" | "live";
export type Signal = "LONG" | "SHORT" | "FLAT";
export type Decision = "ALLOW" | "DENY";

export type RuntimeConfig = {
  chainId: number;
  rpcUrl: string;
  oracleUrl: string;
  subsquidUrl: string;
  uiFeeReceiver: string;
  marketSymbol: string;
  collateralSymbol: string;
  payAmount: bigint;
  leverageBps: bigint;
  allowedSlippageBps: number;
  maxOpenPositions: number;
  maxDailyTrades: number;
  maxRiskBpsPerTrade: number;
  stopLossBps: number;
  equityUsd: bigint;
  cooldownSec: number;
  pollIntervalSec: number;
  fastWindow: number;
  slowWindow: number;
  volWindow: number;
  minVolBps: number;
  maxVolBps: number;
  executionMode: ExecutionMode;
  killSwitch: boolean;
  runOnce: boolean;
  /** Bypass GMX SDK order simulation (use only if simulation is broken; tx still executes on-chain). */
  skipOrderSimulation: boolean;
  /** First cycle only: place LONG or SHORT regardless of strategy (live smoke test). */
  liveTestOrder: "LONG" | "SHORT" | null;
};

export type TokenDataLite = {
  symbol: string;
  decimals: number;
  prices: {
    minPrice: bigint;
    maxPrice: bigint;
  };
};

export type PositionInfoLite = {
  marketAddress: string;
  isLong: boolean;
};

export type PositionsInfoData = Record<string, PositionInfoLite>;

export type MarketContext = {
  marketAddress: string;
  indexTokenAddress: string;
  collateralTokenAddress: string;
  indexSymbol: string;
  collateralSymbol: string;
};

export type StrategyState = {
  prices: bigint[];
};

export type StrategySnapshot = {
  signal: Signal;
  latestPrice: bigint;
  fastMa: number;
  slowMa: number;
  avgVolBps: number;
  reason: string;
};

export type RiskInput = {
  config: RuntimeConfig;
  payToken: TokenDataLite;
  positions: PositionsInfoData;
  context: MarketContext;
  signal: Signal;
  nowMs: number;
  dailyTrades: number;
  lastEntryTsMs: number | null;
};

export type RiskResult = {
  decision: Decision;
  reason: string;
  estimatedRiskUsd: bigint;
  riskCapUsd: bigint;
  notionalUsd: bigint;
};

export type LoopDeps = {
  sdk: GmxSdk;
  config: RuntimeConfig;
};

export function listPositions(positions: PositionsInfoData): PositionInfoLite[] {
  return Object.values(positions);
}
