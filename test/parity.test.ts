/**
 * Cross-language parity & on-chain enforcement suite (t_6e9c6da1 AC1-AC6).
 *
 * The TypeScript signer (src/agents/certificate.ts) and the Solidity registry
 * (contracts/QuorumRegistry.sol) MUST compute byte-identical ballot digests and
 * certificate hashes, and QuorumRegistry.submitDecision MUST enforce:
 *   1. Registered agent membership via `agentControl[agentId]` (unregistered
 *      agent or wrong signer reverts).
 *   2. On-chain policy threshold via `policyThreshold[policyId]` (unregistered
 *      policy reverts; caller cannot pass `requiredApprovals = 0`).
 *   3. On-chain decision derivation (`approvals >= requiredApprovals ? 1 : 0`;
 *      caller cannot forge `decision = 1` with insufficient approvals).
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { createAddressFromString, type Address } from '@ethereumjs/util';
import { createVM, type VM } from '@ethereumjs/vm';
import { getBytes, hashMessage, Interface, keccak256, toUtf8Bytes, verifyMessage, Wallet } from 'ethers';
import {
  agentIdHash,
  certificateHash,
  eip191Digest,
  splitSignature,
  voteDigest,
  VOTE_BYTE,
} from '../src/agents/certificate.js';

const here = dirname(fileURLToPath(import.meta.url));
const SOL_PATH = join(here, '..', 'contracts', 'QuorumRegistry.sol');

const FACT_HASH = keccak256(toUtf8Bytes('parity.fact'));
const POLICY_ID = keccak256(toUtf8Bytes('parity.policy'));
const AGENT_IDS = ['ledger-01', 'sentinel-02', 'meridian-03'] as const;
const AGENT_VOTES = ['APPROVE', 'APPROVE', 'DENY'] as const; // approvals = 2 of 3
const REQUIRED_APPROVALS = 2;

function agentWallet(id: string): Wallet {
  return new Wallet(keccak256(toUtf8Bytes(`parity-test-key:${id}`)));
}

interface CallResult {
  ok: boolean;
  data: string;
}

describe('QuorumRegistry ⇄ certificate.ts parity & membership/threshold enforcement', () => {
  let vm: VM;
  let iface: Interface;
  let registry: Address;
  const owner = createAddressFromString('0x9999999999999999999999999999999999999999');
  const nonOwner = createAddressFromString('0x1111111111111111111111111111111111111111');

  async function callAs(sender: Address, fn: string, args: unknown[]): Promise<CallResult> {
    const data = Buffer.from(getBytes(iface.encodeFunctionData(fn, args)));
    const res = await vm.evm.runCall({ caller: sender, to: registry, data, gasLimit: 10_000_000n, value: 0n });
    const out = '0x' + Buffer.from(res.execResult.returnValue).toString('hex');
    return { ok: !res.execResult.exceptionError, data: out };
  }

  function call(fn: string, args: unknown[]): Promise<CallResult> {
    return callAs(owner, fn, args);
  }

  function selectorOf(errorName: string): string {
    return iface.getError(errorName)!.selector;
  }

  beforeAll(async () => {
    const require = createRequire(import.meta.url);
    const solc = require('solc') as { compile(stdInput: string): string };
    const input = {
      language: 'Solidity' as const,
      sources: { 'QuorumRegistry.sol': { content: readFileSync(SOL_PATH, 'utf8') } },
      settings: {
        optimizer: { enabled: true, runs: 200 },
        viaIR: true,
        evmVersion: 'shanghai',
        outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
      },
    };
    const compiled = JSON.parse(solc.compile(JSON.stringify(input))) as {
      errors?: { severity: string; formattedMessage: string }[];
      contracts: Record<string, Record<string, { abi: unknown[]; evm: { bytecode: { object: string } } }>>;
    };
    const fatal = (compiled.errors ?? []).filter((e) => e.severity === 'error');
    expect(fatal, fatal.map((e) => e.formattedMessage).join('\n')).toEqual([]);
    const artifact = compiled.contracts['QuorumRegistry.sol']!['QuorumRegistry']!;
    expect(artifact.evm.bytecode.object.length).toBeGreaterThan(0);

    iface = new Interface(artifact.abi as never);
    vm = await createVM();
    const deploy = await vm.evm.runCall({
      caller: owner,
      data: Buffer.from(artifact.evm.bytecode.object, 'hex'),
      gasLimit: 60_000_000n,
      value: 0n,
    });
    expect(deploy.execResult.exceptionError?.error).toBeUndefined();
    registry = deploy.createdAddress!;

    // Register roster agents and policy threshold on-chain (AC4)
    for (const id of AGENT_IDS) {
      const reg = await call('registerAgent', [agentIdHash(id), agentWallet(id).address]);
      expect(reg.ok, `registerAgent(${id}) reverted: ${reg.data}`).toBe(true);
    }
    const pol = await call('registerPolicy', [POLICY_ID, REQUIRED_APPROVALS]);
    expect(pol.ok, `registerPolicy reverted: ${pol.data}`).toBe(true);
  }, 180_000);

  it('contract exposes canonical digest helpers and enforces 7-arg submitDecision (no caller threshold/decision/signers)', () => {
    expect(iface.hasFunction('ballotDigestOf')).toBe(true);
    expect(iface.hasFunction('certificateHashOf')).toBe(true);
    expect(iface.getFunction('submitDecision')!.inputs.length).toBe(7);
  });

  it('ballot digest: Solidity keccak(abi.encode(...)) === TS voteDigest(round 2), all agents × all vote bytes', async () => {
    for (const agentId of AGENT_IDS) {
      for (const vote of ['ABSTAIN', 'APPROVE', 'DENY'] as const) {
        const ts = voteDigest({ factHash: FACT_HASH, policyId: POLICY_ID, round: 2, agentId, vote });
        const chain = await call('ballotDigestOf', [FACT_HASH, POLICY_ID, 2, agentIdHash(agentId), VOTE_BYTE[vote]]);
        expect(chain.ok, `ballotDigestOf reverted: ${chain.data}`).toBe(true);
        expect(chain.data).toBe(ts);
      }
    }
  });

  it('certificate hash: Solidity === TS certificateHash, with approvals bound on both sides', async () => {
    const ts = certificateHash({ factHash: FACT_HASH, policyId: POLICY_ID, decision: 'EXECUTE', approvals: 2, fleetSize: 3 });
    const chain = await call('certificateHashOf', [FACT_HASH, POLICY_ID, 1, 2, 3]);
    expect(chain.ok).toBe(true);
    expect(chain.data).toBe(ts);

    const a2 = await call('certificateHashOf', [FACT_HASH, POLICY_ID, 1, 2, 3]);
    const a3 = await call('certificateHashOf', [FACT_HASH, POLICY_ID, 1, 3, 3]);
    expect(a2.data).not.toBe(a3.data);
  });

  it('EIP-191 framing: signature over raw digest bytes (\\n32) recovers; hex-string framing (\\n66) does not', async () => {
    const w = agentWallet(AGENT_IDS[0]!);
    const digest = voteDigest({ factHash: FACT_HASH, policyId: POLICY_ID, round: 2, agentId: AGENT_IDS[0]!, vote: 'APPROVE' });
    expect(eip191Digest(digest)).toBe(hashMessage(getBytes(digest)));
    const good = await w.signMessage(getBytes(digest));
    expect(verifyMessage(getBytes(digest), good).toLowerCase()).toBe(w.address.toLowerCase());
    const bad = await w.signMessage(digest);
    expect(verifyMessage(getBytes(digest), bad).toLowerCase()).not.toBe(w.address.toLowerCase());
  });

  it('submitDecision accepts registered TS-signed ballots and derives EXECUTE from on-chain threshold', async () => {
    const wallets = AGENT_IDS.map(agentWallet);
    const ballots = AGENT_IDS.map((agentId, i) => ({
      digest: voteDigest({ factHash: FACT_HASH, policyId: POLICY_ID, round: 2, agentId, vote: AGENT_VOTES[i]! }),
      wallet: wallets[i]!,
      vote: AGENT_VOTES[i]!,
    }));
    const sigs = await Promise.all(ballots.map((b) => b.wallet.signMessage(getBytes(b.digest))));
    const parts = sigs.map(splitSignature);

    const sub = await callAs(nonOwner, 'submitDecision', [
      FACT_HASH,
      POLICY_ID,
      AGENT_IDS.map(agentIdHash),
      parts.map((p) => p.r),
      parts.map((p) => p.s),
      parts.map((p) => p.v),
      ballots.map((b) => VOTE_BYTE[b.vote]),
    ]);
    expect(sub.ok, `submitDecision reverted: ${sub.data}`).toBe(true);

    const expectedCert = certificateHash({
      factHash: FACT_HASH,
      policyId: POLICY_ID,
      decision: 'EXECUTE',
      approvals: 2,
      fleetSize: 3,
    });
    expect(sub.data).toBe(expectedCert);

    const [recCert, recDecision, recApprovals, recFleet] = iface
      .decodeFunctionResult('decisions', (await call('decisions', [FACT_HASH])).data)
      .toArray() as [string, bigint, bigint, bigint];
    expect(recCert).toBe(expectedCert);
    expect(recDecision).toBe(1n);
    expect(recApprovals).toBe(2n);
    expect(recFleet).toBe(3n);
  }, 30_000);

  it('AC1: unregistered agent reverts UnregisteredAgent even with a valid signature', async () => {
    const fact = keccak256(toUtf8Bytes('parity.fact.unregistered'));
    const rogueId = 'rogue-99';
    const rogueWallet = agentWallet(rogueId);
    const digest = voteDigest({ factHash: fact, policyId: POLICY_ID, round: 2, agentId: rogueId, vote: 'APPROVE' });
    const { r, s, v } = splitSignature(await rogueWallet.signMessage(getBytes(digest)));

    const sub = await call('submitDecision', [
      fact,
      POLICY_ID,
      [agentIdHash(rogueId)],
      [r],
      [s],
      [v],
      [VOTE_BYTE.APPROVE],
    ]);
    expect(sub.ok).toBe(false);
    expect(sub.data.startsWith(selectorOf('UnregisteredAgent'))).toBe(true);
  }, 30_000);

  it('AC1: ballot signed by wrong key for a registered agent reverts BadSigner', async () => {
    const fact = keccak256(toUtf8Bytes('parity.fact.wrongsigner'));
    const targetId = AGENT_IDS[0]!;
    const impostorWallet = agentWallet('impostor-key');
    const digest = voteDigest({ factHash: fact, policyId: POLICY_ID, round: 2, agentId: targetId, vote: 'APPROVE' });
    const { r, s, v } = splitSignature(await impostorWallet.signMessage(getBytes(digest)));

    const sub = await call('submitDecision', [
      fact,
      POLICY_ID,
      [agentIdHash(targetId)],
      [r],
      [s],
      [v],
      [VOTE_BYTE.APPROVE],
    ]);
    expect(sub.ok).toBe(false);
    expect(sub.data.startsWith(selectorOf('BadSigner'))).toBe(true);
  }, 30_000);

  it('AC2: unregistered policy reverts UnregisteredPolicy and registerPolicy(0) reverts BadQuorum', async () => {
    const unknownPolicy = keccak256(toUtf8Bytes('parity.policy.unknown'));
    const zeroPol = await call('registerPolicy', [unknownPolicy, 0]);
    expect(zeroPol.ok).toBe(false);
    expect(zeroPol.data.startsWith(selectorOf('BadQuorum'))).toBe(true);

    const fact = keccak256(toUtf8Bytes('parity.fact.unregpolicy'));
    const digest = voteDigest({ factHash: fact, policyId: unknownPolicy, round: 2, agentId: AGENT_IDS[0]!, vote: 'APPROVE' });
    const { r, s, v } = splitSignature(await agentWallet(AGENT_IDS[0]!).signMessage(getBytes(digest)));
    const sub = await call('submitDecision', [
      fact,
      unknownPolicy,
      [agentIdHash(AGENT_IDS[0]!)],
      [r],
      [s],
      [v],
      [VOTE_BYTE.APPROVE],
    ]);
    expect(sub.ok).toBe(false);
    expect(sub.data.startsWith(selectorOf('UnregisteredPolicy'))).toBe(true);
  }, 30_000);

  it('AC3: insufficient approvals against on-chain threshold records REJECT (0), never EXECUTE', async () => {
    const fact = keccak256(toUtf8Bytes('parity.fact.reject'));
    const votes = ['APPROVE', 'DENY', 'DENY'] as const; // 1 approval < REQUIRED_APPROVALS (2)
    const wallets = AGENT_IDS.map(agentWallet);
    const sigs = await Promise.all(
      AGENT_IDS.map((agentId, i) =>
        wallets[i]!.signMessage(
          getBytes(voteDigest({ factHash: fact, policyId: POLICY_ID, round: 2, agentId, vote: votes[i]! })),
        ),
      ),
    );
    const parts = sigs.map(splitSignature);

    const sub = await call('submitDecision', [
      fact,
      POLICY_ID,
      AGENT_IDS.map(agentIdHash),
      parts.map((p) => p.r),
      parts.map((p) => p.s),
      parts.map((p) => p.v),
      votes.map((x) => VOTE_BYTE[x]),
    ]);
    expect(sub.ok, `submitDecision reverted: ${sub.data}`).toBe(true);

    const [, recDecision, recApprovals, recFleet] = iface
      .decodeFunctionResult('decisions', (await call('decisions', [fact])).data)
      .toArray() as [string, bigint, bigint, bigint];
    expect(recDecision).toBe(0n); // REJECT
    expect(recApprovals).toBe(1n);
    expect(recFleet).toBe(3n);
  }, 30_000);

  it('tamper control: flipping one vote byte reverts BadSigner on-chain', async () => {
    const tamperFact = keccak256(toUtf8Bytes('parity.fact.tamper'));
    const wallets = AGENT_IDS.map(agentWallet);
    const sigs = await Promise.all(
      AGENT_IDS.map((agentId, i) =>
        wallets[i]!.signMessage(
          getBytes(voteDigest({ factHash: tamperFact, policyId: POLICY_ID, round: 2, agentId, vote: AGENT_VOTES[i]! })),
        ),
      ),
    );
    const parts = sigs.map(splitSignature);
    const votes: number[] = AGENT_VOTES.map((v) => VOTE_BYTE[v]);
    votes[2] = (votes[2]! + 1) % 3;

    const sub = await call('submitDecision', [
      tamperFact,
      POLICY_ID,
      AGENT_IDS.map(agentIdHash),
      parts.map((p) => p.r),
      parts.map((p) => p.s),
      parts.map((p) => p.v),
      votes,
    ]);
    expect(sub.ok).toBe(false);
    expect(sub.data.startsWith(selectorOf('BadSigner'))).toBe(true);
  }, 30_000);

  it('duplicate-signer control: the same ballot twice reverts DuplicateSigner', async () => {
    const dupFact = keccak256(toUtf8Bytes('parity.fact.dup'));
    const dupAgentId = agentIdHash(AGENT_IDS[0]!);
    const digest = voteDigest({ factHash: dupFact, policyId: POLICY_ID, round: 2, agentId: AGENT_IDS[0]!, vote: 'APPROVE' });
    const w = agentWallet(AGENT_IDS[0]!);
    const { r, s, v } = splitSignature(await w.signMessage(getBytes(digest)));

    const sub = await call('submitDecision', [
      dupFact,
      POLICY_ID,
      [dupAgentId, dupAgentId],
      [r, r],
      [s, s],
      [v, v],
      [VOTE_BYTE.APPROVE, VOTE_BYTE.APPROVE],
    ]);
    expect(sub.ok).toBe(false);
    expect(sub.data.startsWith(selectorOf('DuplicateSigner'))).toBe(true);
  }, 30_000);
});
