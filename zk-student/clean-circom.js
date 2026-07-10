const fs = require("fs");

function cleanFile(path) {
  let data = fs.readFileSync(path, "utf8");

  // remove BOM if present
  data = data.replace(/^\uFEFF/, "");

  // convert CRLF to LF
  data = data.replace(/\r\n/g, "\n");

  // remove invisible control characters (except normal spaces and tabs)
  data = data.replace(/[^\x09\x0A\x0D\x20-\x7E]/g, "");

  fs.writeFileSync(path, data, "utf8");
  console.log(`✅ Cleaned ${path}`);
}

cleanFile("circuits/student.circom");
