// scripts/merkle.ts
import { buildPoseidon } from "circomlibjs";

export type LeafParts = {
  anchor: string;            // decimal string
  graduated_flag: number;    // 0|1
  grades: number[];          // length 72
};

export async function poseidonRoll(arr: bigint[], poseidon: any): Promise<bigint> {
  let h = 0n;
  for (const x of arr) h = poseidon(h, x);
  return h;
}

export async function computeLeaf(lp: LeafParts, poseidon: any): Promise<bigint> {
  const gradesBig = lp.grades.map(BigInt);
  const gCommit = await poseidonRoll(gradesBig, poseidon);
  return poseidon(BigInt(lp.anchor), BigInt(lp.graduated_flag), gCommit);
}

export async function buildTreeAndPath(
  leaves: bigint[],
  targetIndex: number,
  levels = 20
) {
  const poseidon = await buildPoseidon();
  let layer: bigint[] = leaves.slice();
  const pathElements: bigint[] = [];
  const pathIndex: number[] = [];

  let idx = targetIndex;

  for (let level = 0; level < levels; level++) {
    if (layer.length % 2 === 1) layer.push(0n);
    const next: bigint[] = [];
    for (let i = 0; i < layer.length; i += 2) {
      const L = layer[i], R = layer[i + 1];
      next.push(poseidon(L, R));
      if (i === (idx & ~1)) {
        const isRight = idx % 2;
        pathIndex.push(isRight);
        pathElements.push(isRight ? layer[i - 1] : layer[i + 1]);
      }
    }
    layer = next;
    idx = Math.floor(idx / 2);
  }
  const root = layer[0] ?? 0n;
  return { root, pathElements, pathIndex };
}
