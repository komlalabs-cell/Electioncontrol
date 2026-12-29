import { build } from "esbuild";
import { cpSync, writeFileSync } from "node:fs";
cpSync("public", "dist", { recursive: true });
await build({
  entryPoints: ["main.js"],
  outfile: "dist/app.js",
  bundle: true,
  external: ["/valley.webp"],
  minify: true,
  loader: { ".woff2": "file", ".png": "dataurl" },
  assetNames: "[name]",
});
