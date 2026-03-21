import type { RuntimeConfig } from "./types";

const UI_FEE_DEFAULT = "0x0BB01f24BD2Ce7aF8C988691d85aC8697f4d577c";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing env ${name}`);
  return value;
}

function envNum(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new Error(`Invalid number env ${name}`);
  return n;
}

function envBigInt(name: string, fallback: bigint): bigint {
  const raw = process.env[name];
  if (!raw) return fallback;
  return BigInt(raw);
}

function envBool(name: string, fallback: boolean): boolean {
  const raw = process.env[name]?.toLowerCase().trim();
  if (!raw) return fallback;
  return raw === "1" || raw === "true" || raw === "yes";
}

function envLiveTestOrder(): "LONG" | "SHORT" | null {
  const raw = process.env.LIVE_TEST_ORDER?.trim().toUpperCase();
  if (raw === "LONG") return "LONG";
  if (raw === "SHORT") return "SHORT";
  return null;
}

export function loadConfig(): RuntimeConfig {
  requireEnv("PRIVATE_KEY");

  const executionMode =
    process.env.EXECUTION_MODE === "paper" ? "paper" : "live";

  return {
    chainId: 42161,
    rpcUrl: process.env.RPC_URL?.trim() || "https://arb1.arbitrum.io/rpc",
    oracleUrl:
      process.env.ORACLE_URL?.trim() || "https://arbitrum-api.gmxinfra.io",
    subsquidUrl:
      process.env.SUBSQUID_URL?.trim() ||
      "https://gmx.squids.live/gmx-synthetics-arbitrum:prod/api/graphql",
    uiFeeReceiver: process.env.UI_FEE_RECEIVER?.trim() || UI_FEE_DEFAULT,
    marketSymbol: process.env.MARKET_SYMBOL?.trim() || "WETH",
    collateralSymbol: process.env.COLLATERAL_SYMBOL?.trim() || "USDC",
    payAmount: envBigInt("PAY_AMOUNT", 1_000_000n),
    leverageBps: envBigInt("LEVERAGE_BPS", 30_000n),
    allowedSlippageBps: envNum("ALLOWED_SLIPPAGE_BPS", 80),
    maxOpenPositions: envNum("MAX_OPEN_POSITIONS", 3),
    maxDailyTrades: envNum("MAX_DAILY_TRADES", 20),
    maxRiskBpsPerTrade: envNum("MAX_RISK_BPS_PER_TRADE", 200),
    stopLossBps: envNum("STOP_LOSS_BPS", 700),
    equityUsd: envBigInt("EQUITY_USD", 2_000n),
    cooldownSec: envNum("COOLDOWN_SEC", 180),
    pollIntervalSec: envNum("POLL_INTERVAL_SEC", 45),
    fastWindow: envNum("FAST_MA_WINDOW", 6),
    slowWindow: envNum("SLOW_MA_WINDOW", 20),
    volWindow: envNum("VOL_WINDOW", 12),
    minVolBps: envNum("MIN_VOL_BPS", 5),
    maxVolBps: envNum("MAX_VOL_BPS", 220),
    executionMode,
    killSwitch: envBool("KILL_SWITCH", false),
    runOnce: envBool("RUN_ONCE", false),
    skipOrderSimulation: envBool("SKIP_ORDER_SIMULATION", false),
    liveTestOrder: envLiveTestOrder(),
  };
}
