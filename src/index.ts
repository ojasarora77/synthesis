/**
 * GMX V2 + Arbitrum bootstrap for Synthesis "Agents That Pay" track.
 * Extend with strategy + risk management; do not commit PRIVATE_KEY.
 *
 * Track rules: https://synthesis-hackathon.vercel.app/skill.md
 */
import "dotenv/config";
import { GmxSdk } from "@gmx-io/sdk";
import { createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { arbitrum } from "viem/chains";

const UI_FEE_DEFAULT = "0x0BB01f24BD2Ce7aF8C988691d85aC8697f4d577c";

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}

async function main() {
  const pk = requireEnv("PRIVATE_KEY");
  const uiFee =
    process.env.UI_FEE_RECEIVER?.trim() || UI_FEE_DEFAULT;

  const account = privateKeyToAccount(pk as `0x${string}`);
  const walletClient = createWalletClient({
    account,
    chain: arbitrum,
    transport: http("https://arb1.arbitrum.io/rpc"),
  });

  const sdk = new GmxSdk({
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    oracleUrl: "https://arbitrum-api.gmxinfra.io",
    subsquidUrl:
      "https://gmx.squids.live/gmx-synthetics-arbitrum:prod/api/graphql",
    account: account.address,
    walletClient,
    settings: {
      uiFeeReceiverAccount: uiFee,
    },
  });

  console.log("Agent wallet:", account.address);
  console.log("uiFeeReceiver:", uiFee);

  const { marketsInfoData, tokensData } = await sdk.markets.getMarketsInfo();
  if (!marketsInfoData || !tokensData) {
    throw new Error("getMarketsInfo() returned no market/token data");
  }

  const ethUsdMarket = Object.values(marketsInfoData).find(
    (m) =>
      tokensData[m.indexTokenAddress]?.symbol === "WETH" && !m.isSpotOnly
  );

  if (!ethUsdMarket) {
    console.log("Could not resolve ETH/USD perp market (WETH index).");
  } else {
    console.log("Sample market (ETH/USD perp):", {
      marketToken: ethUsdMarket.marketTokenAddress,
      longToken: ethUsdMarket.longTokenAddress,
      shortToken: ethUsdMarket.shortTokenAddress,
    });
  }

  const positionsInfo = await sdk.positions.getPositionsInfo({
    marketsInfoData,
    tokensData,
    showPnlInLeverage: false,
  });
  console.log("Open positions count:", Object.keys(positionsInfo).length);

  console.log(
    "\nNext: implement strategy in a separate module; use sdk.orders.long/short with small size; " +
      "register agentWalletAddress in submission metadata per track skill."
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
