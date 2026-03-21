import type { RuntimeConfig, Signal, StrategySnapshot, StrategyState } from "./types";

function average(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function toNumPrice(p: bigint): number {
  return Number(p) / 1e30;
}

function averageVolBps(prices: number[]): number {
  if (prices.length < 2) return 0;

  const returnsBps: number[] = [];
  for (let i = 1; i < prices.length; i += 1) {
    const prev = prices[i - 1];
    const curr = prices[i];
    if (prev <= 0) continue;
    returnsBps.push((Math.abs(curr - prev) / prev) * 10_000);
  }
  if (returnsBps.length === 0) return 0;
  return average(returnsBps);
}

export function buildSignal(
  state: StrategyState,
  latestPrice: bigint,
  config: RuntimeConfig
): StrategySnapshot {
  state.prices.push(latestPrice);
  const maxKeep = Math.max(config.slowWindow + 2, config.volWindow + 2);
  if (state.prices.length > maxKeep) state.prices.shift();

  if (state.prices.length < config.slowWindow) {
    return {
      signal: "FLAT",
      latestPrice,
      fastMa: 0,
      slowMa: 0,
      avgVolBps: 0,
      reason: "Warmup: not enough price samples yet",
    };
  }

  const prices = state.prices.map(toNumPrice);
  const fastSlice = prices.slice(-config.fastWindow);
  const slowSlice = prices.slice(-config.slowWindow);
  const volSlice = prices.slice(-config.volWindow);

  const fastMa = average(fastSlice);
  const slowMa = average(slowSlice);
  const avgVolBps = averageVolBps(volSlice);

  if (avgVolBps < config.minVolBps) {
    return {
      signal: "FLAT",
      latestPrice,
      fastMa,
      slowMa,
      avgVolBps,
      reason: "Volatility too low",
    };
  }

  if (avgVolBps > config.maxVolBps) {
    return {
      signal: "FLAT",
      latestPrice,
      fastMa,
      slowMa,
      avgVolBps,
      reason: "Volatility too high",
    };
  }

  const spreadBps = ((fastMa - slowMa) / slowMa) * 10_000;
  let signal: Signal = "FLAT";
  if (spreadBps > 4) signal = "LONG";
  if (spreadBps < -4) signal = "SHORT";

  return {
    signal,
    latestPrice,
    fastMa,
    slowMa,
    avgVolBps,
    reason: `MA spread bps=${spreadBps.toFixed(2)}`,
  };
}
