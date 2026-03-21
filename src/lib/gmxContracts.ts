import type { Address } from "viem";

/** GMX V2 Arbitrum — must match @gmx-io/sdk configs for chain 42161. */
export const ARBITRUM_GMX = {
  ExchangeRouter: "0x1C3fa76e6E1088bCE750f23a5BFcffa1efEF6A41",
  OrderVault: "0x31eF83a530Fde1B38EE9A18093A333D8Bbbc40D5",
  SyntheticsRouter: "0x7452c558d45f8afC8c83dAe62C3f8A5BE19c71f6",
  SubaccountRouter: "0xdD00F639725E19a209880A44962Bc93b51B1B161",
  WETH: "0x82aF49447D8a07e3bd95BD0d56f35241523fBab1",
} as const;

export const GMX_APPROVAL_SPENDERS: Address[] = [
  ARBITRUM_GMX.ExchangeRouter,
  ARBITRUM_GMX.OrderVault,
  ARBITRUM_GMX.SyntheticsRouter,
  ARBITRUM_GMX.SubaccountRouter,
];
