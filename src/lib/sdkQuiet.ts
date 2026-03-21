import type { GmxSdk } from "@gmx-io/sdk";

/**
 * GMX SDK logs console.warn for on-chain markets whose tokens are not yet in the
 * bundled token list. Those markets are skipped; supported markets still load.
 *
 * It also console.log("Market info error", …) when a market's DataStore multicall
 * fails; the logged objects can stringify to huge ABI/calldata hex (not "random").
 * We hide both so logs stay readable.
 */
export async function getMarketsInfoQuiet(
  sdk: GmxSdk
): Promise<Awaited<ReturnType<GmxSdk["markets"]["getMarketsInfo"]>>> {
  const prevWarn = console.warn;
  const prevLog = console.log;
  console.warn = (...args: unknown[]) => {
    const msg = String(args[0] ?? "");
    if (msg.startsWith("Unsupported market")) return;
    prevWarn.apply(console, args);
  };
  console.log = (...args: unknown[]) => {
    if (args[0] === "Market info error") return;
    prevLog.apply(console, args);
  };
  try {
    return await sdk.markets.getMarketsInfo();
  } finally {
    console.warn = prevWarn;
    console.log = prevLog;
  }
}
