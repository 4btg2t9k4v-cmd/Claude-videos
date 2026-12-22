// node build.mjs  ->  index.html (one standalone page)
import { readFileSync, writeFileSync } from "node:fs";
const at = (f) => new URL(f, import.meta.url);
const read = (f) => readFileSync(at(f), "utf8");
const { ISO_CSS } = await import("./kit/iso-kit.mjs");
const kit = read("kit/iso-kit.mjs").replace(/^export /gm, "").replace(/const ISO_CSS = `[\s\S]*?`;/, "");
const figs = ["common", "card", "press", "gantry", "bench"].map((n) => `// ---- ${n}\n` + read(`src/${n}.js`)).join("\n");
const js = `// Drawing kit: github.com/wheresryan22/anatomy, MIT License, Copyright (c) 2026 Ryan\n${kit}\n{\n${figs}\n}`;
writeFileSync(at("index.html"), read("src/page.html")
  .replace("/*ISO_CSS*/", () => ISO_CSS).replace("/*PAGE_CSS*/", () => read("src/page.css"))
  .replace("/*SCRIPT*/", () => js.replace(/<\/(script)/gi, "<\\/$1")));
console.log("wrote index.html");
