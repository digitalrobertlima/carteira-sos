// Monta dist/carteira-sos.html: um único arquivo, com estilo, código e licenças embutidos.
// Uso: npm run build
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { brotliCompressSync, constants } from "node:zlib";

const ler = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

const js = (await build({
  entryPoints: [new URL("./src/tela.js", import.meta.url).pathname],
  bundle: true, minify: true, format: "iife", target: "es2020", write: false, legalComments: "none", charset: "utf8",
})).outputFiles[0].text.trim().replace(/<\/script/gi, "<\\/script");

const css = ler("./src/estilo.css").replace(/\n/g, "");

const MIT = ler("./LICENSE").split("\n").slice(4).join("\n").trim(); // texto da permissão MIT (igual para todos)
const bibliotecas = ["@noble/curves", "@noble/hashes", "@scure/base", "@scure/bip32", "@scure/bip39"].map((nome) => {
  const pkg = JSON.parse(ler(`./node_modules/${nome}/package.json`));
  const copyright = ler(`./node_modules/${nome}/LICENSE`).split("\n").find((l) => l.startsWith("Copyright"));
  if (pkg.license !== "MIT") throw new Error(`${nome} não é MIT: ${pkg.license}`);
  return `${nome} ${pkg.version}: ${copyright}`;
});
const escapar = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const licencas = escapar([
  "Carteira SOS: " + ler("./LICENSE").split("\n").find((l) => l.startsWith("Copyright")),
  "",
  "Bibliotecas embutidas (todas com licença MIT):",
  ...bibliotecas,
  "",
  "Texto da licença MIT (vale para a Carteira SOS e para cada biblioteca acima):",
  "",
  MIT,
].join("\n"));

const html = ler("./src/pagina.html")
  .replace("{{CSS}}", () => css)
  .replace("{{LICENCAS}}", () => licencas)
  .replace("{{JS}}", () => js);

mkdirSync(new URL("./dist/", import.meta.url), { recursive: true });
writeFileSync(new URL("./dist/carteira-sos.html", import.meta.url), html);
const sha = createHash("sha256").update(html).digest("hex");
writeFileSync(new URL("./dist/SHA256SUMS.txt", import.meta.url), `${sha}  carteira-sos.html\n`);
const br = brotliCompressSync(Buffer.from(html), { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 24 } });
console.log(`dist/carteira-sos.html: ${html.length.toLocaleString("pt-BR")} bytes | brotli: ${br.length.toLocaleString("pt-BR")} bytes`);
console.log(`SHA-256: ${sha}`);
