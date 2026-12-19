// Testes com vetores oficiais dos padrões (BIP-39, 44, 49, 84, 86, 380) e casos de leitura da frase.
// Rodar: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { mnemonicToSeedSync } from "@scure/bip39";
import { hex } from "@scure/base";
import {
  analisarFrase, abrirCarteira, procurarEndereco, checksumDescritor, gerarFrase, limparPalavras, avisosSenhaExtra,
} from "../src/nucleo.js";

// Frase de teste PÚBLICA usada nos próprios documentos dos padrões. Nunca use para guardar dinheiro.
const ABANDON = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";

test("BIP-39: semente com senha extra TREZOR (vetor oficial)", () => {
  assert.equal(
    hex.encode(mnemonicToSeedSync(ABANDON, "TREZOR")),
    "c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04",
  );
});

test("Bitcoin principal: primeiro endereço de cada tipo (vetores dos BIPs 44, 49, 84 e 86)", () => {
  const c = abrirCarteira({ frase: ABANDON, quantidade: 2 });
  const porId = Object.fromEntries(c.bitcoin.map((t) => [t.id, t]));
  assert.equal(porId.legado.enderecos[0].endereco, "1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA");
  assert.equal(porId["segwit-compat"].enderecos[0].endereco, "37VucYSaXLCAsxYyAPfbSi9eh4iEcbShgf");
  assert.equal(porId.segwit.enderecos[0].endereco, "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu");
  assert.equal(porId.segwit.enderecos[1].endereco, "bc1qnjg0jd8228aq7egyzacy8cys3knf9xvrerkf9g");
  assert.equal(porId.taproot.enderecos[0].endereco, "bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr");
  assert.equal(porId.taproot.enderecos[1].endereco, "bc1p4qhjn9zdvkux4e44uhx8tc55attvtyu358kutcqkudyccelu0was9fqzwh");
  assert.equal(porId.segwit.chaveConta,
    "zpub6rFR7y4Q2AijBEqTUquhVz398htDFrtymD9xYYfG1m4wAcvPhXNfE3EfH1r1ADqtfSdVCToUG868RvUUkgDKf31mGDtKsAYz2oz2AGutZYs");
  assert.equal(c.impressaoDigital, "73c5da0a");
});

test("EVM: primeiro endereço no caminho padrão m/44'/60'/0'/0/0", () => {
  const c = abrirCarteira({ frase: ABANDON, quantidade: 1 });
  assert.equal(c.evm[0].enderecos[0].endereco, "0x9858EfFD232B4033E47d90003D41EC34EcaEda94");
});

test("Senha extra muda tudo (outra carteira, sem erro)", () => {
  const sem = abrirCarteira({ frase: ABANDON, quantidade: 1 });
  const com = abrirCarteira({ frase: ABANDON, senhaExtra: "TREZOR", quantidade: 1 });
  assert.notEqual(sem.impressaoDigital, com.impressaoDigital);
  assert.notEqual(sem.bitcoin[1].enderecos[0].endereco, com.bitcoin[1].enderecos[0].endereco);
});

test("BIP-380: checksum de descritor (vetor oficial)", () => {
  assert.equal(checksumDescritor("raw(deadbeef)"), "raw(deadbeef)#89f8spxm");
});

test("Leitura: números, acentos, maiúsculas e quebras de linha são ignorados", () => {
  const bagunçada = "1. Abandon  2) ABANDON\n3- abandon 4 abandon 5 abandon 6 abandon 7 abandon 8 abandon 9 abandon 10 abandon 11 abandôn 12 about";
  const a = analisarFrase(bagunçada);
  assert.equal(a.ok, true, a.mensagem);
  assert.equal(a.frase, ABANDON);
  assert.equal(a.idioma, "en");
});

test("Leitura: 4 primeiras letras bastam (completa a palavra)", () => {
  const a = analisarFrase("aban aban aban aban aban aban aban aban aban aban aban abou");
  assert.equal(a.ok, true, a.mensagem);
  assert.equal(a.frase, ABANDON);
  assert.equal(a.completadas.length, 12);
});

test("Leitura: palavra errada é apontada com sugestões", () => {
  const a = analisarFrase(ABANDON.replace(/about$/, "abuot"));
  assert.equal(a.ok, false);
  assert.equal(a.problemas.length, 1);
  assert.equal(a.problemas[0].posicao, 12);
  assert.ok(a.problemas[0].sugestoes.includes("about"));
});

test("Leitura: palavras certas na ordem errada são recusadas (checksum)", () => {
  const trocada = "about abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon";
  const a = analisarFrase(trocada);
  assert.equal(a.ok, false);
  assert.match(a.mensagem, /não fecha/);
});

test("Frases novas em português e inglês, 12 e 24 palavras, são válidas e reconhecidas", () => {
  for (const idioma of ["pt", "en"]) {
    for (const n of [12, 24]) {
      const f = gerarFrase(idioma, n);
      const a = analisarFrase(f);
      assert.equal(a.ok, true, a.mensagem);
      assert.equal(a.idioma, idioma);
      assert.equal(limparPalavras(f).length, n);
    }
  }
});

test("Procurar endereço: acha o caminho certo (recebimento, troco e EVM)", () => {
  const r1 = procurarEndereco({ frase: ABANDON, alvo: "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu" });
  assert.deepEqual(r1.achados.map((x) => x.caminho), ["m/84'/0'/0'/0/0"]);
  const c = abrirCarteira({ frase: ABANDON, conta: 1, quantidade: 1 });
  const r2 = procurarEndereco({ frase: ABANDON, alvo: c.bitcoin[0].enderecos[0].endereco });
  assert.deepEqual(r2.achados.map((x) => x.caminho), ["m/86'/0'/1'/0/0"]);
  const r3 = procurarEndereco({ frase: ABANDON, alvo: "0x9858effd232b4033e47d90003d41ec34ecaeda94" });
  assert.deepEqual(r3.achados.map((x) => x.caminho), ["m/44'/60'/0'/0/0"]);
  const r4 = procurarEndereco({ frase: ABANDON, senhaExtra: "errada", alvo: "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu" });
  assert.equal(r4.achados.length, 0);
});

test("Rede de teste: endereços tb1 e chaves tpub/vpub", () => {
  const c = abrirCarteira({ frase: ABANDON, rede: "teste", quantidade: 1 });
  const porId = Object.fromEntries(c.bitcoin.map((t) => [t.id, t]));
  assert.equal(porId.segwit.enderecos[0].endereco, "tb1q6rz28mcfaxtmd6v789l9rrlrusdprr9pqcpvkl");
  assert.match(porId.segwit.chaveConta, /^vpub/);
  assert.match(porId.taproot.enderecos[0].endereco, /^tb1p/);
});

test("Avisos da senha extra", () => {
  assert.equal(avisosSenhaExtra("").length, 0);
  assert.ok(avisosSenhaExtra(" senha").length >= 1);
  assert.ok(avisosSenhaExtra("coração").some((a) => a.includes("acento")));
});
