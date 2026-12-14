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

const files = walk("src");
const icons = new Set();
const filesUsing = [];

for (const f of files) {
  const c = fs.readFileSync(f, "utf8");
  const matches = c.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]lucide-react['"]/gs);
  let hit = false;
  for (const x of matches) {
    hit = true;
    for (const part of x[1].split(",")) {
      let n = part.replace(/\/\*[\s\S]*?\*\//g, "").trim();
      if (!n) continue;
      n = n.replace(/^type\s+/, "").trim();
      if (n === "LucideIcon" || n.startsWith("type ")) continue;
      icons.add(n);
    }
  }
  if (hit) filesUsing.push(f);
}

console.log([...icons].sort().join("\n"));
console.log("---COUNT---", icons.size);
console.log("---FILES---", filesUsing.length);
