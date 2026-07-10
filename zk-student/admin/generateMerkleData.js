// admin/generateMerkleData.js
const { buildPoseidon } = require("circomlibjs"); // only to get the field F.p
const { MerkleTree } = require("fixed-merkle-tree");
const fs = require("fs");
const path = require("path");

async function main() {
  const poseidon = await buildPoseidon(); // we only need poseidon.F for the prime
  const F = poseidon.F;
  const P = BigInt(F.p); // prime modulus used by your circuit

  // --- Field-safe cubic hash2 (matches Circom Hash2: s=a+b+7; out = s^3 mod P)
  function norm(x) {
    // normalize any number/string/BigInt into 0..P-1 BigInt
    let bi = BigInt(x);
    bi %= P;
    if (bi < 0n) bi += P;
    return bi;
  }

  function hash2(a, b) {
    const A = norm(a);
    const B = norm(b);
    const s = (A + B + 7n) % P;
    const t = (s * s) % P;
    return (t * s) % P; // s^3 mod P
  }

  // --- Field-safe cubic hash3 (matches Circom Hash3: s=a+b+c+11; out = s^3 mod P)
  function hash3(a, b, c) {
    const A = norm(a);
    const B = norm(b);
    const C = norm(c);
    const s = (A + B + C + 11n) % P;
    const t = (s * s) % P;
    return (t * s) % P; // s^3 mod P
  }

  // --- rollingHash (PoseidonRoll equivalent) using hash2 repeatedly
  function rollingHash(arr) {
    let h = 0n;
    for (let i = 0; i < arr.length; i++) {
      h = hash2(h, BigInt(arr[i]));
    }
    return h;
  }

  // constants (mirror your circuit)
  const N_LEVELS = 20;
  const NUM_SEMESTERS = 8;
  const NUM_SUBJECTS = 9;
  const L = NUM_SEMESTERS * NUM_SUBJECTS; // 72

  function padGrades(grades, length = L) {
    const padded = Array.from(grades);
    while (padded.length < length) padded.push(0);
    return padded.slice(0, length);
  }

  // Example dataset — replace with DB fetch in real usage
  const students = [
    { anchor: 1, graduated_flag: 1, grades: padGrades([9, 8, 7]) },
    { anchor: 2, graduated_flag: 0, grades: padGrades([6, 7, 5]) },
    { anchor: 3, graduated_flag: 1, grades: padGrades([8, 9, 9]) },
    { anchor: 4, graduated_flag: 0, grades: padGrades([5, 6, 7]) },
  ];

  // compute leaves (use Hash3 exactly as in Circom)
  const leaves = students.map((s) => {
    const gradesCommitment = rollingHash(s.grades); // BigInt
    const leaf = hash3(BigInt(s.anchor), BigInt(s.graduated_flag), gradesCommitment);
    return leaf; // BigInt already normalized to field range
  });

  // fixed-merkle-tree expects the hashFunction to return values we can compare.
  // We'll pass strings since the library may stringify/compare.
  const tree = new MerkleTree(N_LEVELS, leaves.map(x => x.toString()), {
    // hashFunction must accept left,right and return the parent as string/BigInt-compatible
    hashFunction: (left, right) => {
      // left/right may be strings (from library). Convert to BigInt and compute our hash2.
      const L = norm(BigInt(left));
      const R = norm(BigInt(right));
      const parent = hash2(L, R);
      return parent.toString();
    },
    // zeroElement should match the circuit's zero (circuit uses 0)
    zeroElement: "0"
  });

  const root = BigInt(tree.root.toString());
  console.log("Merkle Root:", root.toString());

  // Ensure output directories exist
  const inputsDir = path.join(process.cwd(), "inputs");
  if (!fs.existsSync(inputsDir)) fs.mkdirSync(inputsDir, { recursive: true });

  // write per-student inputs, ensure exact lengths and stringified BigInts
  students.forEach((s, i) => {
    // fixed-merkle-tree's path(i) returns an object like { pathElements, pathIndices }
    const p = tree.path(i);
    // depending on library version, p may be an array or object; normalize:
    let pathElements = p.pathElements || p[0] || [];
    let pathIndex = p.pathIndices || p[1] || [];

    // normalize to strings and pad
    pathElements = pathElements.map(x => x === undefined ? "0" : x.toString());
    while (pathElements.length < N_LEVELS) pathElements.push("0");
    pathElements = pathElements.slice(0, N_LEVELS);

    // pathIndex as numbers 0/1, pad to N_LEVELS
    pathIndex = pathIndex.map(x => (x === undefined ? 0 : Number(x)));
    while (pathIndex.length < N_LEVELS) pathIndex.push(0);
    pathIndex = pathIndex.slice(0, N_LEVELS);

    const gradesStrings = s.grades.map(g => String(g)); // small ints OK as strings

    const studentInput = {
      anchor: String(s.anchor),                // circuits accept numeric strings
      grades: gradesStrings,
      graduated_flag: String(s.graduated_flag),
      pathElements: pathElements,              // array of strings
      pathIndex: pathIndex,                    // array of integers 0/1
      merkleRoot: root.toString(),
      queryType: 1
    };

    // JSON stringify BigInt-safe (we used strings everywhere, but keep replacer for safety)
    fs.writeFileSync(
      path.join(inputsDir, `student_${i + 1}.input.json`),
      JSON.stringify(studentInput, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2)
    );
    console.log(`Wrote inputs/student_${i + 1}.input.json`);
  });

  // also write a root file for verifier if you want
  fs.writeFileSync(path.join(process.cwd(), "build", "merkleRoot.json"), JSON.stringify({ root: root.toString() }, null, 2));
  console.log("Wrote build/merkleRoot.json");
}

main().catch(err => {
  console.error("Fatal error:", err);
  process.exit(1);
});
