// Carteira SOS — núcleo (sem tela, sem internet).
// Transforma uma frase de recuperação (BIP-39) em endereços públicos de Bitcoin e de redes EVM (Polygon).
// Versão 0: SOMENTE LEITURA. Nenhuma chave privada sai deste arquivo.
//
// Licença MIT. Bibliotecas usadas (todas MIT): @noble/curves, @noble/hashes, @scure/base, @scure/bip32, @scure/bip39.

import { secp256k1, schnorr } from "@noble/curves/secp256k1.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { ripemd160 } from "@noble/hashes/legacy.js";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { bech32, bech32m, createBase58check, hex } from "@scure/base";
import { HDKey } from "@scure/bip32";
import { generateMnemonic, mnemonicToSeedSync, validateMnemonic } from "@scure/bip39";
import { wordlist as LISTA_EN } from "@scure/bip39/wordlists/english.js";
import { wordlist as LISTA_PT } from "@scure/bip39/wordlists/portuguese.js";

const base58check = createBase58check(sha256);
const hash160 = (b) => ripemd160(sha256(b));

export const LISTAS = { en: LISTA_EN, pt: LISTA_PT };
export const NOME_IDIOMA = { en: "inglês", pt: "português" };
const INDICE = { en: new Set(LISTA_EN), pt: new Set(LISTA_PT) };
const TAMANHOS_VALIDOS = [12, 15, 18, 21, 24];

// ---------------------------------------------------------------------------
// 1. Ler a frase como uma pessoa escreveria no papel
// ---------------------------------------------------------------------------

/**
 * Limpa o texto digitado: tira acentos, números ("1.", "2)"), pontuação e espaços extras.
 * As listas oficiais em português e inglês só têm letras de a até z, sem acento.
 */
export function limparPalavras(texto) {
  return String(texto || "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

function distancia(a, b) {
  const m = a.length, n = b.length;
  let ant = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const atual = [i];
    for (let j = 1; j <= n; j++) {
      atual[j] = Math.min(ant[j] + 1, atual[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    ant = atual;
  }
  return ant[n];
}

/** Sugere palavras parecidas da lista (mesmo começo ou até 2 letras diferentes). */
export function sugerir(palavra, idioma) {
  const lista = LISTAS[idioma];
  const prefixo = palavra.slice(0, 4);
  const porPrefixo = prefixo.length >= 3 ? lista.filter((w) => w.startsWith(prefixo)) : [];
  const porDistancia = lista
    .map((w) => [w, distancia(palavra, w)])
    .filter(([, d]) => d <= 2)
    .sort((x, y) => x[1] - y[1])
    .map(([w]) => w);
  return [...new Set([...porPrefixo, ...porDistancia])].slice(0, 6);
}

/** Nas listas oficiais, as 4 primeiras letras já identificam a palavra. Completa "abac" → "abacate". */
function completar(palavra, idioma) {
  if (INDICE[idioma].has(palavra)) return palavra;
  if (palavra.length < 4) return null;
  const achadas = LISTAS[idioma].filter((w) => w.startsWith(palavra));
  return achadas.length === 1 ? achadas[0] : null;
}

/**
 * Analisa a frase digitada e diz, em português, o que está certo e o que está errado.
 * Retorna { ok, idioma, frase, palavras, problemas, completadas, mensagem }.
 */
export function analisarFrase(texto) {
  const brutas = limparPalavras(texto);
  const resultado = { ok: false, idioma: null, frase: null, palavras: brutas, problemas: [], completadas: [], mensagem: "" };
  if (brutas.length === 0) {
    resultado.mensagem = "Digite as palavras da frase de recuperação.";
    return resultado;
  }

  // Tenta cada idioma e fica com o que reconhece mais palavras.
  const tentativas = ["pt", "en"].map((idioma) => {
    const completadas = [];
    const palavras = brutas.map((p, i) => {
      const c = completar(p, idioma);
      if (c && c !== p) completadas.push({ posicao: i + 1, digitado: p, palavra: c });
      return c;
    });
    const reconhecidas = palavras.filter(Boolean).length;
    return { idioma, palavras, completadas, reconhecidas };
  });
  tentativas.sort((a, b) => b.reconhecidas - a.reconhecidas);

  // Se as duas listas reconhecem tudo, prefere a que tem checksum válido.
  const completas = tentativas.filter((t) => t.reconhecidas === brutas.length);
  let escolhida = tentativas[0];
  if (completas.length > 1) {
    escolhida = completas.find((t) => validateMnemonic(t.palavras.join(" "), LISTAS[t.idioma])) || completas[0];
  }

  resultado.idioma = escolhida.idioma;
  resultado.completadas = escolhida.completadas;
  resultado.problemas = escolhida.palavras
    .map((p, i) => (p ? null : { posicao: i + 1, digitado: brutas[i], sugestoes: sugerir(brutas[i], escolhida.idioma) }))
    .filter(Boolean);

  if (!TAMANHOS_VALIDOS.includes(brutas.length)) {
    resultado.mensagem = `A frase tem ${brutas.length} palavras. Frases válidas têm 12, 15, 18, 21 ou 24 palavras.`;
    return resultado;
  }
  if (resultado.problemas.length) {
    resultado.mensagem = `${resultado.problemas.length} palavra(s) não existe(m) na lista oficial em ${NOME_IDIOMA[escolhida.idioma]}.`;
    return resultado;
  }

  const frase = escolhida.palavras.join(" ");
  if (!validateMnemonic(frase, LISTAS[escolhida.idioma])) {
    resultado.mensagem =
      "Todas as palavras existem, mas a combinação não fecha (a última palavra funciona como um dígito verificador). " +
      "Provavelmente há uma palavra trocada ou fora de ordem.";
    return resultado;
  }

  resultado.ok = true;
  resultado.frase = frase;
  resultado.palavras = escolhida.palavras;
  resultado.mensagem = `Frase válida: ${brutas.length} palavras em ${NOME_IDIOMA[escolhida.idioma]}.`;
  return resultado;
}

/** Avisos sobre a senha extra (ela precisa ser digitada exatamente igual). */
export function avisosSenhaExtra(senha) {
  const avisos = [];
  if (!senha) return avisos;
  if (/^\s|\s$/.test(senha)) avisos.push("A senha extra começa ou termina com espaço. Espaço conta como caractere.");
  if (/\s{2,}/.test(senha)) avisos.push("A senha extra tem dois espaços seguidos.");
  if (/[^\x00-\x7f]/.test(senha)) avisos.push("A senha extra tem acento ou símbolo especial. Confira se está igual ao papel.");
  return avisos;
}

/** Cria uma frase nova (12 ou 24 palavras) usando o gerador aleatório seguro do navegador. */
export function gerarFrase(idioma = "pt", quantidade = 24) {
  const bits = { 12: 128, 15: 160, 18: 192, 21: 224, 24: 256 }[quantidade];
  if (!bits) throw new Error("Quantidade de palavras inválida");
  return generateMnemonic(LISTAS[idioma], bits);
}

// ---------------------------------------------------------------------------
// 2. Endereços
// ---------------------------------------------------------------------------

const VERSOES = {
  principal: {
    xpub: { public: 0x0488b21e, private: 0x0488ade4 },
    ypub: { public: 0x049d7cb2, private: 0x049d7878 },
    zpub: { public: 0x04b24746, private: 0x04b2430c },
  },
  teste: {
    xpub: { public: 0x043587cf, private: 0x04358394 },
    ypub: { public: 0x044a5262, private: 0x044a4e28 },
    zpub: { public: 0x045f1cf6, private: 0x045f18bc },
  },
};

const REDE_BTC = {
  principal: { moeda: 0, hrp: "bc", p2pkh: 0x00, p2sh: 0x05 },
  teste: { moeda: 1, hrp: "tb", p2pkh: 0x6f, p2sh: 0xc4 },
};

function base58comVersao(versao, dados) {
  return base58check.encode(Uint8Array.from([versao, ...dados]));
}

function segwit(hrp, versao, programa) {
  const words = [versao, ...bech32.toWords(programa)];
  return versao === 0 ? bech32.encode(hrp, words) : bech32m.encode(hrp, words);
}

/** Chave Taproot (BIP-86): Q = P + hash("TapTweak", P)·G, sem script. */
export function chaveTaproot(pub33) {
  const x = pub33.slice(1);
  const P = schnorr.utils.lift_x(BigInt("0x" + hex.encode(x)));
  const t = BigInt("0x" + hex.encode(schnorr.utils.taggedHash("TapTweak", x)));
  if (t >= secp256k1.Point.CURVE().n) throw new Error("tweak inválido");
  const Q = P.add(secp256k1.Point.BASE.multiply(t));
  return Q.toBytes(true).slice(1);
}

export const TIPOS_BTC = [
  {
    id: "taproot", proposito: 86, nome: "Taproot", comeca: { principal: "bc1p", teste: "tb1p" }, versao: "xpub",
    descritor: (k) => `tr(${k})`,
    endereco: (pub, r) => segwit(r.hrp, 1, chaveTaproot(pub)),
  },
  {
    id: "segwit", proposito: 84, nome: "SegWit nativo", comeca: { principal: "bc1q", teste: "tb1q" }, versao: "zpub",
    descritor: (k) => `wpkh(${k})`,
    endereco: (pub, r) => segwit(r.hrp, 0, hash160(pub)),
  },
  {
    id: "segwit-compat", proposito: 49, nome: "SegWit compatível", comeca: { principal: "3", teste: "2" }, versao: "ypub",
    descritor: (k) => `sh(wpkh(${k}))`,
    endereco: (pub, r) => base58comVersao(r.p2sh, hash160(Uint8Array.from([0x00, 0x14, ...hash160(pub)]))),
  },
  {
    id: "legado", proposito: 44, nome: "Legado", comeca: { principal: "1", teste: "m ou n" }, versao: "xpub",
    descritor: (k) => `pkh(${k})`,
    endereco: (pub, r) => base58comVersao(r.p2pkh, hash160(pub)),
  },
];

/** Endereço EVM (Ethereum, Polygon...) com letras maiúsculas de verificação (EIP-55). */
export function enderecoEvm(pub33) {
  const semPrefixo = secp256k1.Point.fromBytes(pub33).toBytes(false).slice(1);
  const minusculo = hex.encode(keccak_256(semPrefixo).slice(-20));
  const h = hex.encode(keccak_256(new TextEncoder().encode(minusculo)));
  let saida = "0x";
  for (let i = 0; i < 40; i++) saida += parseInt(h[i], 16) >= 8 ? minusculo[i].toUpperCase() : minusculo[i];
  return saida;
}

export const PADROES_EVM = [
  { id: "evm-padrao", nome: "Padrão (carteira do xBRL, MetaMask e a maioria)", caminho: (i) => `m/44'/60'/0'/0/${i}` },
  { id: "evm-ledger", nome: "Padrão Ledger Live", caminho: (i) => `m/44'/60'/${i}'/0/0` },
];

// Descritores (BIP-380): o formato que Sparrow, Bitcoin Core e outras carteiras usam para "só olhar" o saldo.
const CHARSET_ENTRADA = "0123456789()[],'/*abcdefgh@:$%{}IJKLMNOPQRSTUVWXYZ&+-.;<=>?!^_|~ijklmnopqrstuvwxyzABCDEFGH`#\"\\ ";
const CHARSET_CHECK = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const GERADORES = [0xf5dee51989n, 0xa9fdca3312n, 0x1bab10e32dn, 0x3706b1677an, 0x644d626ffdn];
function polymod(c, v) {
  const c0 = c >> 35n;
  c = ((c & 0x7ffffffffn) << 5n) ^ BigInt(v);
  for (let i = 0; i < 5; i++) if ((c0 >> BigInt(i)) & 1n) c ^= GERADORES[i];
  return c;
}
export function checksumDescritor(desc) {
  let c = 1n, cls = 0, n = 0;
  for (const ch of desc) {
    const pos = CHARSET_ENTRADA.indexOf(ch);
    if (pos < 0) throw new Error("caractere inválido no descritor");
    c = polymod(c, pos & 31);
    cls = cls * 3 + (pos >> 5);
    if (++n === 3) { c = polymod(c, cls); cls = 0; n = 0; }
  }
  if (n > 0) c = polymod(c, cls);
  for (let i = 0; i < 8; i++) c = polymod(c, 0);
  c ^= 1n;
  let s = "";
  for (let j = 0; j < 8; j++) s += CHARSET_CHECK[Number((c >> BigInt(5 * (7 - j))) & 31n)];
  return `${desc}#${s}`;
}

const hex8 = (n) => (n >>> 0).toString(16).padStart(8, "0");

function chaveComVersao(no, versoes) {
  return new HDKey({
    versions: versoes, depth: no.depth, index: no.index, parentFingerprint: no.parentFingerprint,
    chainCode: no.chainCode, publicKey: no.publicKey,
  }).publicExtendedKey;
}

/** Abre a carteira: devolve tudo o que é público (endereços, chaves de conta, descritores). */
export function abrirCarteira({ frase, senhaExtra = "", rede = "principal", conta = 0, quantidade = 5 }) {
  const raiz = HDKey.fromMasterSeed(mnemonicToSeedSync(frase, senhaExtra));
  const impressaoDigital = hex8(raiz.fingerprint);
  const r = REDE_BTC[rede];

  const bitcoin = TIPOS_BTC.map((tipo) => {
    const caminhoConta = `m/${tipo.proposito}'/${r.moeda}'/${conta}'`;
    const noConta = raiz.derive(caminhoConta);
    const xpubDescritor = chaveComVersao(noConta, VERSOES[rede].xpub);
    const origem = `[${impressaoDigital}/${tipo.proposito}h/${r.moeda}h/${conta}h]${xpubDescritor}`;
    const enderecos = [];
    for (let i = 0; i < quantidade; i++) {
      const pub = noConta.deriveChild(0).deriveChild(i).publicKey;
      enderecos.push({ caminho: `${caminhoConta}/0/${i}`, endereco: tipo.endereco(pub, r) });
    }
    return {
      id: tipo.id, nome: tipo.nome, comeca: tipo.comeca[rede], caminhoConta,
      chaveConta: chaveComVersao(noConta, VERSOES[rede][tipo.versao]),
      descritores: {
        recebimento: checksumDescritor(tipo.descritor(`${origem}/0/*`)),
        troco: checksumDescritor(tipo.descritor(`${origem}/1/*`)),
      },
      enderecos,
    };
  });

  const evm = PADROES_EVM.map((p) => ({
    id: p.id, nome: p.nome,
    enderecos: Array.from({ length: quantidade }, (_, i) => {
      const i2 = p.id === "evm-ledger" ? conta + i : i;
      const caminho = p.id === "evm-ledger" ? p.caminho(i2) : `m/44'/60'/${conta}'/0/${i}`;
      return { caminho, endereco: enderecoEvm(raiz.derive(caminho).publicKey) };
    }),
  }));

  return { impressaoDigital, rede, conta, bitcoin, evm };
}

/** Diz se um texto parece endereço de Bitcoin (principal/teste) ou EVM. */
export function tipoDeEndereco(alvo) {
  const a = String(alvo || "").trim();
  if (/^0x[0-9a-fA-F]{40}$/.test(a)) return { familia: "evm" };
  if (/^(bc1|[13])/i.test(a)) return { familia: "btc", rede: "principal" };
  if (/^(tb1|[mn2])/i.test(a)) return { familia: "btc", rede: "teste" };
  return null;
}

/**
 * Procura um endereço conhecido dentro da frase: em todos os tipos, contas 0..contas-1,
 * recebimento e troco, índices 0..limite-1. Serve para conferir backup e senha extra.
 */
export function procurarEndereco({ frase, senhaExtra = "", alvo, limite = 20, contas = 3 }) {
  const tipo = tipoDeEndereco(alvo);
  if (!tipo) return { reconhecido: false, achados: [] };
  const alvoNorm = tipo.familia === "evm" ? alvo.trim().toLowerCase() : alvo.trim();
  const raiz = HDKey.fromMasterSeed(mnemonicToSeedSync(frase, senhaExtra));
  const achados = [];
  let testados = 0;

  if (tipo.familia === "evm") {
    const vistos = new Set(); // os dois padrões coincidem no índice 0 (m/44'/60'/0'/0/0)
    for (const p of PADROES_EVM) {
      for (let i = 0; i < limite; i++) {
        const caminho = p.caminho(i);
        if (vistos.has(caminho)) continue;
        vistos.add(caminho);
        testados++;
        if (enderecoEvm(raiz.derive(caminho).publicKey).toLowerCase() === alvoNorm) achados.push({ tipo: p.nome, caminho });
      }
    }
  } else {
    const r = REDE_BTC[tipo.rede];
    for (const t of TIPOS_BTC) {
      for (let c = 0; c < contas; c++) {
        const noConta = raiz.derive(`m/${t.proposito}'/${r.moeda}'/${c}'`);
        for (const ramo of [0, 1]) {
          const noRamo = noConta.deriveChild(ramo);
          for (let i = 0; i < limite; i++) {
            testados++;
            const end = t.endereco(noRamo.deriveChild(i).publicKey, r);
            const igual = end.startsWith("bc1") || end.startsWith("tb1") ? end === alvoNorm.toLowerCase() : end === alvoNorm;
            if (igual) achados.push({ tipo: t.nome, caminho: `m/${t.proposito}'/${r.moeda}'/${c}'/${ramo}/${i}`, troco: ramo === 1 });
          }
        }
      }
    }
  }
  return { reconhecido: true, familia: tipo.familia, achados, testados };
}

export const VERSAO = "0.1.0";
