# zk-academic-credentials

> Privacy-preserving verification of student academic records using zero-knowledge proofs, on-chain verification, and NFT credentials.

![status](https://img.shields.io/badge/status-proof--of--concept-orange)
![circom](https://img.shields.io/badge/circom-2.2.3-blue)
![groth16](https://img.shields.io/badge/proof-Groth16-green)
![license](https://img.shields.io/badge/license-MIT-lightgrey)

---

## The problem

Today, when a student needs to prove something about their academic record — *"I graduated"*, *"I have no failed/backlog subjects"* — they must hand over their **entire transcript**, exposing every grade to the verifier (an employer, another university, a scholarship body).

**zk-academic-credentials** lets a student prove a *specific fact* about their record **without revealing the underlying grades**. An institution issues the records; a company verifies a claim; the grades themselves never leave the student's device.

## How it works

```
                INSTITUTION (issuer)                     STUDENT (prover)                    COMPANY (verifier)
                ──────────────────                       ───────────────                     ──────────────────
  all student records                          private: grades[72], anchor,          public: merkleRoot, queryType, result
        │                                                graduated_flag                          │
        ▼                                                     │                                  │
  build Merkle tree ──► publish root on-chain                 ▼                                  │
                              │                     ┌───────────────────┐                        │
                              │                     │  Circom circuit   │  Groth16 proof         │
                              └────────────────────►│  student.circom   │ ─────────────┐         │
                                                    └───────────────────┘              ▼         ▼
                                                                              ┌──────────────────────────┐
                                                                              │   Verifier.sol (on-chain) │
                                                                              │   verifyProof(...) == true │
                                                                              └────────────┬─────────────┘
                                                                                           ▼
                                                                                 mint GradeNFT (ERC-721)
                                                                                 → IPFS credential doc
```

1. The **institution** collects all student records, hashes each into a leaf, and builds a **Merkle tree**. The tree **root** is published on-chain as the single source of truth.
2. A **student** holds their private record (grades, ID, graduation flag) plus a **Merkle path** proving membership in the official tree.
3. The student runs the **Circom circuit** to produce a **Groth16 zero-knowledge proof** answering one query — while keeping grades secret.
4. A **company** verifies the proof against the on-chain **`Verifier.sol`** and the published root. On success, a **`GradeNFT`** (ERC-721) can be minted as a tamper-proof, ownable credential linking to an IPFS document.

## The circuit

Main circuit: [`zk-student/circuits/student.circom`](zk-student/circuits/student.circom) — `StudentRecordCircuit`.

**Private inputs (never revealed):** `grades[72]` (8 semesters × 9 subjects), `anchor` (student ID), `graduated_flag`, `pathElements[20]`, `pathIndex[20]`.
**Public inputs / outputs:** `merkleRoot`, `queryType`, and a single boolean `result`.

Three supported queries (`queryType`):

| queryType | Question answered | Output `result` |
|:---------:|-------------------|-----------------|
| `0` | Does the student have a **backlog** (any failed subject)? | 1 = has backlog |
| `1` | Has the student **graduated**? | 1 = graduated |
| `2` | Is the record a **member** of the official tree? | 1 = member |

## Repository layout

```
zk-academic-credentials/
├── zk-student/                 # ZK backend (the substance)
│   ├── circuits/student.circom # main circuit
│   ├── contracts/              # GradeNFT.sol (ERC-721) + Verifier.sol
│   ├── scripts/                # prove.ts, verify.ts, merkle.ts, encode.ts
│   ├── admin/                  # generateMerkleData.js (enrollment stub)
│   ├── inputs/                 # sample student records
│   └── build/                  # compiled circuit, keys, sample proofs
├── zk-student-web/             # Next.js frontend (scaffold — see roadmap)
└── docs/ROADMAP.md             # plan to take this from PoC to product
```

## Getting started

### Prerequisites
- [Node.js](https://nodejs.org) 18+
- [circom](https://docs.circom.io) 2.2.3 and [snarkjs](https://github.com/iden3/snarkjs) (`npm i -g snarkjs`)

### Run the prove / verify pipeline
```bash
cd zk-student
npm install

# 1. Compile the circuit
npm run compile

# 2. Trusted setup (Powers of Tau + Groth16 zkey)
npm run ptau:new && npm run ptau:contribute && npm run ptau:prepare
npm run zkey:setup && npm run zkey:contribute && npm run vk:export

# 3. Generate a witness + proof for a query (0=backlog, 1=graduated, 2=membership)
npm run witness
npm run prove

# 4. Verify
npm run verify

# 5. (optional) Export the Solidity verifier
npm run verifier:sol
```

Scripts are defined in [`zk-student/package.json`](zk-student/package.json). The TypeScript helper [`scripts/prove.ts`](zk-student/scripts/prove.ts) wires the Merkle path + witness generation end-to-end.

## Status & known limitations

This is a **proof-of-concept / academic project**. The ZK proving pipeline runs and produces verifiable proofs, but it is **not production-ready**. Two issues must be fixed before any real deployment:

1. **Merkle root binding is disabled.** The constraint that ties the proof to the official record is commented out at [`zk-student/circuits/student.circom:195`](zk-student/circuits/student.circom#L195) (`mp.root === merkleRoot`). Without it, a proof does not actually prove membership — a student could submit fabricated grades.
2. **Toy hash functions.** `Hash2` / `Hash3` in the circuit use `(a + b + …)³`, not a real hash. They must be replaced with **Poseidon** (available in `circomlib`) to be collision-resistant.

The web app (`zk-student-web/`) is currently a Next.js scaffold with dependencies wired (ethers, prisma, snarkjs, Pinata/IPFS) but no application screens yet.

See **[docs/ROADMAP.md](docs/ROADMAP.md)** for the full plan to complete the project.

## License

MIT

## Author

Built as a blockchain / zero-knowledge project. Contributions and feedback welcome.
