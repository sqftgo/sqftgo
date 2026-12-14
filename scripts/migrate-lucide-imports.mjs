import fs from "fs";
import path from "path";

function walk(d, a = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory() && e.name !== "node_modules") walk(p, a);
    else if (/\.(tsx?|jsx?)$/.test(e.name)) a.push(p);
  }
  return a;
}

const FROM = /from\s*["']lucide-react["']/g;
const TO = 'from "@/lib/icons/lucide"';

let changed = 0;
for (const f of walk("src")) {
  const before = fs.readFileSync(f, "utf8");
  if (!FROM.test(before)) continue;
  FROM.lastIndex = 0;
  const after = before.replace(FROM, TO);
  if (after !== before) {
    fs.writeFileSync(f, after);
    changed++;
    console.log(f);
  }
}
console.log(`Updated ${changed} files`);
