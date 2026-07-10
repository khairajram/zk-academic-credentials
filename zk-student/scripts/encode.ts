// scripts/encode.ts
import { utils } from "ffjavascript";
const { unstringifyBigInts } = utils;

const map: Record<string, number> = {
  S: 10, A: 9, B: 8, C: 7, U: 1
};

export function encodeGrades(semesters: string[][], totalSem = 8, perSem = 9): number[] {
  const out: number[] = [];
  for (let s = 0; s < totalSem; s++) {
    const row = semesters[s] || [];
    for (let i = 0; i < perSem; i++) {
      const g = row[i];
      out.push(g ? (map[g.toUpperCase()] ?? 0) : 0);
    }
  }
  return out;
}

export function randomAnchor(): string {
  // 254-bit random (fits bn128 field)
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let acc = 0n;
  for (const b of bytes) acc = (acc << 8n) + BigInt(b);
  // leave as decimal string
  return acc.toString();
}

// quick demo if called directly
if (require.main === module) {
  const grades = encodeGrades([
    ["A","A","B","B","C","C","A","B","A"],
    ["A","B","C","B","C","C","B","B","A"]
  ]);
  const anchor = randomAnchor();
  console.log({ anchor, grades });
}
