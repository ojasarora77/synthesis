import "dotenv/config";
import { loadConfig } from "./lib/config";
import { createSdk } from "./lib/gmxClient";
import { runLoop } from "./lib/runtime";

async function main() {
  const config = loadConfig();
  const { sdk, account } = createSdk(config);

  console.log("Agent wallet:", account.address);
  console.log("uiFeeReceiver:", config.uiFeeReceiver);
  console.log("executionMode:", config.executionMode);
  console.log("killSwitch:", config.killSwitch);
  if (config.liveTestOrder) {
    console.log("liveTestOrder (first cycle only):", config.liveTestOrder);
  }

  await runLoop(sdk, config);
}

main().catch((err) => {
  console.error("Fatal runtime error:", err);
  process.exit(1);
});
