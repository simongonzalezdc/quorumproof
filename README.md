# QuorumProof

**A prototype agent fleet that reaches locally audited decisions from Attestcoin-verified cross-chain facts — on Creditcoin.**

Three heterogeneous AI agents independently deliberate over a transaction that has been
cryptographically verified inside Creditcoin's trust domain (Attestcoin Protocol, BlockProver
precompile `0x…FD2` on CC3 testnet). They vote, debate, revise under documented rules, and
produce a signed local `QuorumCertificate` (`EXECUTE` or `REJECT`). Every step — the proof,
both ballots, every signature, the certificate — is recorded and locally verifiable.
On-chain enforcement is not operational: `QuorumRegistry` is not deployed (faucet-gated), and
the shipped TypeScript signer and Solidity contract compute different ballot digests. Do not
treat a demo result as an on-chain action or guarantee.

BUIDL CTC 2026 Fall entry · **AI track** (#AI Agents #Onchain Decisioning #Verified Data)

![dashboard](design-shots/02-deliberation-execute.png)

---

## Why a fleet

A single AI agent is a single point of failure with a confident voice. QuorumProof explores
multi-agent decisioning the way consensus treats blocks: **no one agent can decide alone.**
The agents are heterogeneous by design — different mandates, different failure modes — so
quorum is a real check, not three copies of one opinion (local demo gate; does not authorize
or move value on-chain):

| Agent | Mandate | Deliberates on | Round-2 revision rule |
|---|---|---|---|
| `ledger-01` | Conservative underwriter — exact-policy compliance or nothing | policy fit | never revises (conviction) |
| `sentinel-02` | Fraud & anomaly control — transaction integrity only, never policy fit | integrity | as sole approver facing a declined fleet: keeps the dissent, discounts confidence, states why |
| `meridian-03` | Market & timing analyst — partial repayments get weighted, not zeroed | materiality vs policy | as sole denier facing a unified approving fleet: softens DENY to ABSTAIN |

An optional fourth **LLM analyst** joins when any OpenAI-compatible endpoint is configured
(`QUORUMPROOF_LLM_URL` / `_MODEL` / `_API_KEY`). The default demo runs fully deterministic:
zero paid services, zero keys, fully reproducible.

## The pipeline (all of it real, all of it free)

```
Ethereum mainnet tx
   │  1. Attestcoin ProofBuilder (hosted proof service, testnet)
   ▼
inclusion proof (Merkle) + continuity proof (attestation chain)
   │  2. BlockProver precompile 0x…FD2 on CC3 testnet — eth_call (staticCall)
   ▼
FACT VERIFIED IN CREDITCOIN'S TRUST DOMAIN        ← no gas, no private key
   │  3. on-chain EvmV1Decoder library — eth_call
   ▼
structured fact (from, to, value, receipt status) + factHash
   │  4. fleet deliberation: round 1 vote (visible in trace) → debate → round 2
   ▼
signed QuorumCertificate (6 secp256k1 ballots bound to factHash)
   │  5. local signature audit (QuorumRegistry is undeployed)
   ▼
LOCAL EXECUTE / REJECT — recorded locally, not on-chain state
```

Steps 1–4 run live in under 3 seconds. Try it:

```bash
npm install
npm run verify-live   # prove a real mainnet tx on CC3 testnet (reads only)
npm run demo          # full fleet: EXECUTE path + REJECT path
npm run serve         # dashboard at http://localhost:8787
npm test              # offline quorum/certificate suite
npm run build         # tsc strict, green
```

## What the judges can verify in one minute

- **Live Attestcoin integration**: `npm run verify-live` → a real Ethereum mainnet
  transaction (3.5999664 ETH, block 25,914,979) proven and verified by Creditcoin's
  BlockProver precompile. All network calls are reads (REST + eth_call) — runs with zero tokens.
- **Live autonomous decisioning**: `npm run demo` → the fleet EXECUTEs the matching
  repayment 3/3, and REJECTs an unrelated inflow 1/3 with a documented, signed dissent.
- **Auditability**: every ballot signature recovers to the agent's control address
  (`npm test` proves tampering is detected); the certificate hash binds decision → fact → policy.
- **UI**: `npm run serve` → watch the fleet deliberate in real time.

## Judging-criteria map (BUIDL CTC 2026 Fall)

| Criterion (from the official brief) | What QuorumProof demonstrates | Where to look |
|---|---|---|
| **Meaningful, functional Attestcoin Protocol integration** (depth is a core scoring criterion) | Proof build (`ProofBuilder`), on-chain verification (`BlockProver` precompile via SDK `PrecompileBlockProver`), and on-chain decoding (`EvmV1Decoder`) run live against CC3 testnet; ballots are audited locally (`QuorumRegistry` is undeployed) | `src/attest/gateway.ts`, `scripts/verify-live.ts`, `contracts/QuorumRegistry.sol` |
| **AI track: apps that process cryptographically verified cross-chain data to autonomously inform decisions** | Agents only ever see facts that passed precompile verification; they decide autonomously (two-round deliberation, no human in the loop) | `src/agents/`, `src/pipeline.ts` |
| **…and trigger on-chain transactions without centralized oracle operators** | **Not yet operational on-chain:** the demo produces a locally audited `EXECUTE` or `REJECT` certificate, while `QuorumRegistry` is undeployed (faucet-gated) and its Solidity ballot digest differs from TypeScript | `contracts/QuorumRegistry.sol`, `src/chain/registry.ts`, `src/agents/certificate.ts` |
| **Original work created during the hackathon** | Authored 2026-09-06 for this event; git history is the provenance record | `git log` |
| **Deployed on a testnet** | Verification and decoding calls hit CC3 testnet (`rpc.cc3-testnet.creditcoin.network`) for mainnet facts via chainKey 3; `QuorumRegistry` itself is **not deployed** (faucet-gated) | `src/config.ts`, `docs/attestcoin-integration.md` |
| **Technical documentation of the setup** | `docs/attestcoin-integration.md` — endpoints, addresses, digest formats, trust model | `docs/` |
| **Submission completeness** | repo + README (this file), integration docs, whitepaper (`docs/whitepaper.pdf`), demo script, video receipt & stills (no video binary tracked in repo), checklist | `docs/submission-checklist.md` |

> Attestcoin proof generation, precompile verification, and on-chain decoding are exercised
> live via CC3 testnet reads. `QuorumRegistry` is undeployed; no on-chain write path is live.

## Repository layout

```
src/
  config.ts             endpoints, chain keys, demo txs (public infra only)
  pipeline.ts           facade: attest → deliberate → enforce
  attest/gateway.ts     AttestcoinGateway — the trust boundary (proof, verify, decode)
  agents/
    types.ts            facts, votes, certificates
    brains.ts           ledger / sentinel / meridian + optional LLM analyst
    fleet.ts            2-round deliberation, quorum gate, signature audit
    certificate.ts      TypeScript ballot digest (differs from Solidity registry)
  chain/registry.ts     local signature audit and undeployed on-chain submission client
  server.ts             node:http dashboard API
  web/                  dependency-free dashboard UI
contracts/QuorumRegistry.sol   undeployed registry contract (digest mismatch with TS)
scripts/verify-live.ts          live Attestcoin proof CLI
test/fleet.test.ts              offline quorum/certificate tests (10)
design-shots/                   dashboard screenshots (Playwright)
docs/                           integration notes, demo script, submission checklist
```

## Testnet & cost story (zero-budget compliant)

- Everything live in the default deterministic demo runs against **CC3 testnet** and public
  Ethereum RPCs with no paid services, API keys, or secrets (the optional LLM analyst uses
  `QUORUMPROOF_LLM_*` env vars when enabled).
- **`npm audit` status (measured 2026-12-08 against `package-lock.json`):** not clean —
  `npm audit --omit=dev` exits 1 with **4 high-severity vulnerabilities** via transitive
  dependencies not directly listed in `package.json`:
  - `follow-redirects` `1.16.0 - 1.16.1` (3 high advisories: `GHSA-q3jh-wrc6-jgq8`,
    `GHSA-8r9p-f939-6h3c`, `GHSA-mrwp-f3q8-3g9p`) via `@gluwa/usc-sdk@0.18.0` →
    `axios@1.20.0` → `follow-redirects@1.16.0`.
  - `ws` `8.0.0 - 8.22.2` (high: `GHSA-37g9-w4hg-h9qr`) via `ethers@6.17.0` →
    `ws@8.21.0` (also flagged along the `@gluwa/usc-sdk` → `ethers` → `ws` chain).
  - Full `npm audit` (prod + dev) exits 1 with **9 vulnerabilities** (1 moderate, 6 high,
    2 critical), adding dev-only advisories in `@vitest/mocker`/`vitest`, `source-map-js`,
    `tinypool`, and `vite`.
  - Neither `follow-redirects` nor `ws` is a direct dependency in `package.json`; dependency
    remediation is tracked as separate Engineering work. Run `npm audit --omit=dev` /
    `npm audit` for live advisory state.
- Precompile verification and on-chain decoding are `eth_call`s: **free, keyless, real.**
- `QuorumRegistry` is **not deployed** (faucet-gated: CC3 testnet gas would come from the
  Creditcoin Discord `discord.gg/Gu43zTfmtc`, `#buidl-ctc-qna` — tokens requested, never
  purchased). In addition, the shipped TypeScript code and Solidity contract compute different
  ballot digests, so the decision flow currently operates in local-enforcement mode only.

## Honest limitations

- Default agent brains are deterministic analytic evaluators (auditable, reproducible).
  The LLM analyst is wired but off by default so the demo never depends on a paid API.
- `QuorumRegistry` is **not deployed** (faucet-gated), and the shipped TypeScript code
  (`src/agents/certificate.ts`) and `contracts/QuorumRegistry.sol` compute different ballot
  digests (`abi.encode` vs `abi.encodePacked`). On-chain decision submission and verification
  are therefore not operational; the repo ships offline TypeScript tests (`test/fleet.test.ts`),
  not Solidity contract tests.
- Demo txs are fixed mainnet transfers chosen to sit below the testnet's attested height;
  any mainnet tx below that height works via the custom-input box.

## License

MIT.
