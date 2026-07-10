// scripts/verify.ts
import fs from "fs";
import cp from "child_process";

function exec(cmd: string) {
  cp.execSync(cmd, { stdio: "inherit" });
}

(async function () {
  exec("npm run verify");

  const publicSignals = JSON.parse(fs.readFileSync("build/public.json", "utf8"));
  // The circuit sets public inputs: merkleRoot, queryType, and output `result` as the last signal.
  // snarkjs orders public signals as defined in circom (inputs then outputs).
  // We'll just print everything:
  console.log("\nParsed public signals:\n", publicSignals);
})();
