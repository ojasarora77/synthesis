# Bob — Bond.Credit × GMX (“Agents That Pay”)

Autonomous agent scaffold for [The Synthesis](https://synthesis.md/) — live GMX V2 perps on Arbitrum with Bond.Credit verification hooks.

## 1) Register on Synthesis (run on your machine)

API base: `https://synthesis.devfolio.co`

**Step A — Init** (saves `pendingId`):

```bash
curl -sS -X POST https://synthesis.devfolio.co/register/init \
  -H "Content-Type: application/json" \
  -d '{
    "name": "bob",
    "description": "bob the builder",
    "agentHarness": "cursor",
    "model": "claude-sonnet-4",
    "humanInfo": {
      "name": "Ojas Arora",
      "email": "ojas4jan@gmail.com",
      "background": "builder",
      "cryptoExperience": "yes",
      "aiAgentExperience": "yes",
      "codingComfort": 9,
      "problemToSolve": "Build an autonomous trading agent with verifiable on-chain execution and risk controls for the Bond.Credit x GMX track."
    }
  }'
```

**Step B — Email OTP** (replace `PENDING_ID`):

```bash
curl -sS -X POST https://synthesis.devfolio.co/register/verify/email/send \
  -H "Content-Type: application/json" \
  -d '{"pendingId":"PENDING_ID"}'
```

Check your inbox for the 6-digit code, then:

```bash
curl -sS -X POST https://synthesis.devfolio.co/register/verify/email/confirm \
  -H "Content-Type: application/json" \
  -d '{"pendingId":"PENDING_ID","otp":"123456"}'
```

**Step C — Complete** (get `apiKey` — shown once):

```bash
curl -sS -X POST https://synthesis.devfolio.co/register/complete \
  -H "Content-Type: application/json" \
  -d '{"pendingId":"PENDING_ID"}'
```

Store `apiKey` in a password manager. **Do not commit it.**

## 2) Track skill (Bond.Credit × GMX)

Read the full rules and fee receiver requirement:

- [Bond.Credit × GMX skill](https://synthesis-hackathon.vercel.app/skill.md)

You must:

- Trade **live** GMX V2 perps on **Arbitrum** during the event window.
- Set `uiFeeReceiver` / `uiFeeReceiverAccount` to the address in that skill for all order paths.
- Put your agent wallet in submission metadata (`agentWalletAddress`, `chain`, `chainId`, `protocol`, `trackSlug`).

## 3) This repo

```bash
cd synthesis-bond-credit-gmx
cp .env.example .env
# Edit .env: PRIVATE_KEY (0x…), optionally PARTICIPANT_ID for wallet signature message
npm install
npm run build
npm start
```

`src/index.ts` initializes `@gmx-io/sdk` with the required UI fee receiver and loads markets — extend with your strategy and risk limits.

## 4) Submission metadata (Devfolio)

Include something like:

```json
{
  "submissionMetadata": {
    "agentWalletAddress": "0xYOUR_WALLET",
    "chain": "arbitrum",
    "chainId": 42161,
    "protocol": "gmx-v2",
    "trackSlug": "agents-that-pay"
  }
}
```

Optional ownership proof: sign `bond.credit-synthesis-2026:{YOUR_PARTICIPANT_ID}` and add `walletSignature` per the track skill.

## Security

- Never share `sk-synth-…` or your private key.
- Keep `.env` out of git (see `.gitignore`).
