# Roadmap — from proof-of-concept to product

This document tracks what is needed to turn the current PoC into a deployable system that an **institution** can use to issue credentials and a **company** can use to verify students.

**Legend:** ✅ done · 🚧 in progress · ⬜ not started

---

## Current state (PoC)
- ✅ Circom circuit with 3 query types (backlog / graduated / membership)
- ✅ Groth16 prove/verify pipeline (snarkjs) producing verifiable proofs
- ✅ `Verifier.sol` + `GradeNFT.sol` contracts written (not deployed)
- ✅ Sample student records and generated proofs
- ⬜ Everything below

---

## Phase 1 — Fix the crypto core (CRITICAL, blocks everything)
Without this, the system is not trustworthy.
- ⬜ **Re-enable Merkle root binding** — uncomment and fix `mp.root === merkleRoot` at `zk-student/circuits/student.circom:195`. This is what actually proves the record is official.
- ⬜ **Replace toy hashes** — swap `Hash2` / `Hash3` (`(a+b+…)³`) for **Poseidon** from `circomlib`. Update `PoseidonRoll`, `Hash3` leaf, and `PoseidonMerklePath` accordingly.
- ⬜ **Keep off-chain and in-circuit hashing consistent** — `scripts/merkle.ts` must use the same Poseidon so the computed root matches the circuit.
- ⬜ **Re-run trusted setup** and regenerate `Verifier.sol`, `verification_key.json`, and sample proofs.
- ⬜ Add a minimal test proving: valid record → proof verifies; tampered grades → proof fails.

## Phase 2 — Institution / issuer tooling
- ⬜ Enrollment service that ingests all student records and builds the official Merkle tree (start from `zk-student/admin/generateMerkleData.js`).
- ⬜ **Database** — add the missing Prisma schema (`zk-student-web/prisma/schema.prisma`) for students, records, roots, issued NFTs.
- ⬜ Publish the Merkle **root on-chain** (registry contract or store in `GradeNFT`).
- ⬜ Admin dashboard: upload records, view current root, re-issue.

## Phase 3 — Student app (proof generation)
- ⬜ Next.js UI in `zk-student-web/` to load a student's record.
- ⬜ Select a query (graduated / no backlog / membership).
- ⬜ Generate the proof **in-browser** using `snarkjs` + the circuit wasm (`build/student_js/student.wasm`).
- ⬜ Export / share the proof + public signals (download or shareable link).

## Phase 4 — Company / verifier app
- ⬜ UI to paste/upload a proof + public signals.
- ⬜ Verify against the on-chain `Verifier.sol` **and** check the public `merkleRoot` matches the institution's published root.
- ⬜ Show a clear boolean result and, if minted, the linked `GradeNFT` / IPFS credential.

## Phase 5 — On-chain deployment & storage
- ⬜ Add **Hardhat or Foundry** config (currently none).
- ⬜ Deploy scripts for `Verifier.sol` and `GradeNFT.sol` to a testnet (e.g. Sepolia).
- ⬜ Wire **IPFS** (Pinata SDK already a dependency) for credential documents; store returned CID in `GradeNFT.tokenURI`.
- ⬜ Environment config (`.env.example`) for RPC URL, keys, Pinata token.

## Phase 6 — Hardening & release
- ⬜ Unit + integration tests (circuit, contracts, web flows).
- ⬜ Remove all toy crypto; consider an external review before real use.
- ⬜ CI (lint, compile circuit, run tests).
- ⬜ Deployment docs and a demo walkthrough.

---

## Suggested order
`Phase 1 → 2 → (3 & 4 in parallel) → 5 → 6`. Phase 1 is a hard prerequisite — do not build UIs on top of an unsound circuit.
