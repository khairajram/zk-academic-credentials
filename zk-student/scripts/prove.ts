// scripts/prove.ts
import { buildPoseidon } from "circomlibjs";
import { computeLeaf, buildTreeAndPath, poseidonRoll, LeafParts } from "./merkle";
import fs from "fs";
import cp from "child_process";
import path from "path";

function exec(cmd: string) {
  cp.execSync(cmd, { stdio: "inherit" });
}

async function main() {
  const queryType = Number(process.argv[2] ?? 0); // 0 backlog, 1 graduated, 2 membership
  const poseidon = await buildPoseidon();

  // Load example student
  const student = JSON.parse(fs.readFileSync("inputs/student.sample.json", "utf8")) as LeafParts;

  // Compute this student's leaf
  const leaf = await computeLeaf(student, poseidon);

  // For demo, build a tree with just this student as index 0
  const { root, pathElements, pathIndex } = await buildTreeAndPath([leaf], 0, 20);

  // Prepare witness input for the circuit
  const witnessInput = {
    anchor: student.anchor,
    grades: student.grades,
    graduated_flag: student.graduated_flag,
    pathElements: pathElements.map(x => x.toString()),
    pathIndex: pathIndex,
    merkleRoot: root.toString(),
    queryType: queryType
  };

  // Write for CLI witness command
  fs.writeFileSync("inputs/witness.input.json", JSON.stringify(witnessInput, null, 2));

  // compile if needed
  if (!fs.existsSync("build/student.r1cs")) exec("npm run compile");

  // ptau / zkey if needed
  if (!fs.existsSync("ptau/pot18_final.ptau")) {
    exec("npm run ptau:new");
    exec("npm run ptau:contribute");
    exec("npm run ptau:prepare");
  }
  if (!fs.existsSync("build/student_final.zkey")) {
    exec("npm run zkey:setup");
    exec("npm run zkey:contribute");
    exec("npm run vk:export");
  }

  // generate witness & proof
  exec("npm run witness");
  exec("npm run prove");
  console.log("\nPublic signals:");
  console.log(fs.readFileSync("build/public.json", "utf8"));
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
