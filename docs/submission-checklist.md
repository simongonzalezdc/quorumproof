# BUIDL CTC 2026 Fall — historical submission checklist (2026-09-09; archived)

Historical contest deadline: **2026-09-13 23:59:00 ET** (expired). Winner announcement 2026-09-20.

## Status (read first)
- **Gate / evidence status:** the historical 2026-09-09 **SHIP 14/14** claim and its cited paths (`docs/cfo-corpus/gates/final-quorumproof-0908.md` and `evidence-final-0908/quorumproof/`) are withdrawn — neither path exists in this repository, and the current UI audit verdict recorded for this task is **HOLD (tapTargets)**, not SHIP. The design system reference is `DESIGN-SYSTEM.md`.
- **Whitepaper PDF:** tracked at `docs/whitepaper.pdf` (generated from `docs/whitepaper.md`).
- **Demo video assets:** `docs/demo-script.md`, `docs/demo-video-receipt.json`, and stills (`docs/demo-video-v21-still-3.png`, `docs/demo-video-v21-still-46.png`, `docs/demo-video-v21-still-115.png`) exist in `docs/`; no video binary (`docs/demo-video.*`) is tracked in this repository.
- **Registry status:** `QuorumRegistry` (`contracts/QuorumRegistry.sol`) is **not deployed** (faucet-gated), and the shipped TypeScript code (`src/agents/certificate.ts`) and Solidity contract compute different ballot digests. No on-chain decision enforcement or guarantee exists.
- **Dependency audit:** `npm audit` is not clean (see `README.md` or run `npm audit --omit=dev` / `npm audit`).
- Nothing in this historical checklist authorizes publishing, uploading, or external submission.

## Hard requirements (from the official brief)
- [ ] Every team member: no criminal record / no pending cases / not sanctioned / legally permitted (solo dev — verify once)
- [x] Meaningful, functional Attestcoin Protocol integration — live-verified (`npm run verify-live`)
- [x] Working integration code running within the project — `src/attest/gateway.ts` + live demo
- [x] Technical documentation — `docs/attestcoin-integration.md`
- [x] Deployed / verified on a testnet (reads only) — live proof verification and decoding hit CC3 testnet; `QuorumRegistry` itself is **not deployed** (faucet-gated)
- [x] Original work created during the hackathon — git history from 2026-09-06
- [x] GitHub repository URL (public) with README — `https://github.com/simongonzalezdc/quorumproof` (includes `docs/whitepaper.pdf`)
- [x] Project deck or whitepaper (PDF URL) — `docs/whitepaper.pdf` committed (`95997ba`), URL `https://github.com/simongonzalezdc/quorumproof/raw/main/docs/whitepaper.pdf`
- [ ] Prototype demo video URL — script + build final; kinocut lane produces, CEO uploads (YouTube unlisted OK), URL pasted here: `________`
- [ ] Team info: first/last name, email, short bio, role, country of residence + citizenship (Telegram/X/LinkedIn/resume optional)

## DoraHacks BUIDL form fields (final copy)
- [ ] Project name: **QuorumProof**
- [ ] Project logo (optional; PNG/SVG) — `design-shots/` can be cropped, or skip (optional field)
- [ ] Project sector: **AI**
- [ ] Project description (short): "A prototype agent fleet that reaches locally audited decisions from Attestcoin-verified cross-chain facts on Creditcoin. QuorumRegistry is not deployed; results are local demo decisions, not on-chain guarantees."
- [ ] Attestcoin Protocol Integration Summary (paste from below)
- [ ] GitHub repo URL: `https://github.com/simongonzalezdc/quorumproof`
- [ ] Deck/whitepaper PDF URL: `https://github.com/simongonzalezdc/quorumproof/raw/main/docs/whitepaper.pdf`
- [ ] Demo video URL: (no video binary in repo; pending upload if ever published)

### Historical integration summary (not operational on-chain)
> QuorumProof's prototype uses the Attestcoin Protocol to build an inclusion + continuity
> proof for a real Ethereum mainnet transaction via ProofBuilder, verify it against the
> BlockProver precompile (0x…FD2) on CC3 testnet via eth_call, and decode the verified
> bytes via EvmV1Decoder into a structured fact for local agent-fleet deliberation and
> local EIP-191 ballot signature auditing. ChainInfo precompile keys map the source chain.
> QuorumRegistry is undeployed (faucet-gated) and its ballot digest differs from the
> TypeScript signer, so no on-chain decision write is currently operational.

## Local verification commands
- `npm run build` — TypeScript compilation (`tsc -p tsconfig.json`)
- `npm test` — 10 offline unit tests in `test/fleet.test.ts` (no network, no Solidity tests)
- `npm run verify-live` — live Attestcoin proof + CC3 precompile verification + decode
- `npm run demo` — local EXECUTE and REJECT fleet deliberation scenarios
- `npm run serve` — local dashboard at `http://localhost:8787` (UI verdict currently **HOLD (tapTargets)**; historical 2026-09-09 console/theme gate evidence is absent)
- `npm audit --omit=dev` / `npm audit` — reports transitive advisories (see `README.md`)

## Archived CEO action list — expired; do not execute
These steps were written for the September 2026 contest submission and are retained only as historical context; the deadline has passed and they are not active authorization.
1. Historical repo push (`main`) and `submission-v1` tag step.
2. Historical demo video upload step (no video file is tracked in this repository).
3. Historical DoraHacks registration (`https://dorahacks.io/hackathon/buidl-ctc-2026-fall`).
4. Historical BUIDL form submission.
5. *(Optional historical note)* Team KYC confirmation; note that deploying `contracts/QuorumRegistry.sol` is faucet-gated and blocked on separate Engineering work to align the TypeScript and Solidity ballot digests. Never purchase tokens.
