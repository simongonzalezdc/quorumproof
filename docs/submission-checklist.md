# BUIDL CTC 2026 Fall — submission checklist (September 2026 archive)

Deadline: **2026-09-13 23:59:00 ET** (extended). Winner announcement 2026-09-20.

## Submission materials

- The Chamber and its midnight-ledger theme are specified in [the design system](../DESIGN-SYSTEM.md). The historical 14/14 design gate has no supporting report in this repository.
- The [whitepaper PDF](whitepaper.pdf) was built from [the Markdown source](whitepaper.md).
- The [demo script](demo-script.md) and [video production receipt](demo-video-receipt.json) are tracked. The receipt records the v2.1 video score of 80.2. The repository contains the script and stills. A public video URL is pending.

## Hard requirements (from the official brief)
- [ ] Every team member: no criminal record / no pending cases / not sanctioned / legally permitted (solo dev — verify once)
- [x] Meaningful, functional Attestcoin Protocol integration — live-verified (`npm run verify-live`)
- [x] Working integration code running within the project — `src/attest/gateway.ts` + live demo
- [x] Technical documentation — `docs/attestcoin-integration.md`
- [ ] Registry deployment — faucet-gated. The live proof verification uses the existing CC3 testnet precompile.
- [x] Original work created during the hackathon — git history from 2026-09-06
- [x] Public GitHub repository with README (URL below)
- [x] Project deck or whitepaper (PDF URL below)
- [ ] Prototype demo video URL — script + build final; kinocut lane produces, CEO uploads (YouTube unlisted OK), URL pasted here: `________`
- [ ] Team info: first/last name, email, short bio, role, country of residence + citizenship (Telegram/X/LinkedIn/resume optional)

## DoraHacks BUIDL form fields (final copy)
- [ ] Project name: **QuorumProof**
- [ ] Project logo (optional; PNG/SVG) — `design-shots/` can be cropped, or skip (optional field)
- [ ] Project sector: **AI**
- [ ] Project description (short): "An agent fleet that reaches auditable, quorum-gated decisions from Attestcoin-verified cross-chain facts on Creditcoin — no centralized oracle, no single-model authority."
- [ ] Attestcoin Protocol Integration Summary (paste from below)
- [ ] GitHub repo URL: `https://github.com/simongonzalezdc/quorumproof`
- [ ] Deck/whitepaper PDF URL: `https://raw.githubusercontent.com/simongonzalezdc/quorumproof/main/docs/whitepaper.pdf`
- [ ] Demo video URL: (kinocut output, after CEO upload)

### Integration summary (paste-ready)
> QuorumProof uses the Attestcoin Protocol as its trust boundary: the hosted
> ProofBuilder generates an inclusion + continuity proof for a real Ethereum
> mainnet transaction; the SDK's PrecompileBlockProver verifies it against the
> BlockProver precompile (0x…FD2) on CC3 testnet via eth_call; the on-chain
> EvmV1Decoder library turns the verified bytes into a structured fact; and the
> fleet signs ballots and verifies them locally. QuorumRegistry is undeployed,
> and its ballot digest differs from the TypeScript signer’s digest. ChainInfo precompile keys map
> the source chain. No centralized oracle operator anywhere in the loop.

## Recheck the demo

- Run `npm run build` and `npm test` for the TypeScript build and offline certificate checks.
- Run `npm run demo` for the local EXECUTE and REJECT decisions.
- Run `npm run serve` to inspect the dashboard in both themes.
- Run `npm audit --omit=dev` and `npm audit` for current dependency findings.

The contest deadline has passed. The original checklist linked to the [DoraHacks event](https://dorahacks.io/hackathon/buidl-ctc-2026-fall). Uploads and submissions require separate approval.
