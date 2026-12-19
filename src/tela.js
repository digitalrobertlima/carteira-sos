// Carteira SOS — tela. Licença MIT.
import {
  analisarFrase, abrirCarteira, procurarEndereco, gerarFrase, avisosSenhaExtra, NOME_IDIOMA, VERSAO,
} from "./nucleo.js";

const $ = (s) => document.querySelector(s);

/** Cria elementos sem usar innerHTML (nada do que é digitado vira HTML). */
function el(tag, attrs = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const f of filhos.flat()) if (f != null && f !== false) e.append(f instanceof Node ? f : String(f));
  return e;
}

function copiar(texto, botao) {
  const ok = () => { const t = botao.textContent; botao.textContent = "Copiado ✓"; setTimeout(() => (botao.textContent = t), 1500); };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(texto).then(ok, () => copiarAntigo(texto) && ok());
  else if (copiarAntigo(texto)) ok();
}
function copiarAntigo(texto) {
  const t = el("textarea", { class: "fora" }); t.value = texto; document.body.append(t); t.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch {} t.remove(); return ok;
}
const botaoCopiar = (texto) => { const b = el("button", { class: "mini", type: "button" }, "Copiar"); b.onclick = () => copiar(texto, b); return b; };

// ---------------------------------------------------------------- abas
function abrirAba(id) {
  document.querySelectorAll("[data-aba]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.aba === id)));
  document.querySelectorAll(".painel").forEach((p) => (p.hidden = p.id !== id));
}
document.querySelectorAll("[data-aba]").forEach((b) => (b.onclick = () => abrirAba(b.dataset.aba)));

// ---------------------------------------------------------------- aviso de internet
function atualizarRede() {
  const aviso = $("#aviso-rede");
  aviso.hidden = !navigator.onLine;
}
addEventListener("online", atualizarRede);
addEventListener("offline", atualizarRede);
atualizarRede();

// ---------------------------------------------------------------- aba 1: abrir
let analise = null;
const campoFrase = $("#frase");
const campoSenha = $("#senha");

function senhaAtual() { return $("#tem-senha").checked ? campoSenha.value : ""; }

function mostrarAnalise() {
  analise = analisarFrase(campoFrase.value);
  const caixa = $("#retorno-frase");
  caixa.replaceChildren();
  if (!campoFrase.value.trim()) { $("#abrir").disabled = true; return; }
  caixa.className = "retorno " + (analise.ok ? "bom" : "alerta");
  caixa.append(el("p", {}, analise.ok ? "✓ " : "⚠ ", analise.mensagem));
  if (analise.completadas.length) {
    caixa.append(el("p", { class: "pequeno" }, "Palavras completadas pelas 4 primeiras letras: ",
      analise.completadas.map((c) => `${c.posicao}. ${c.digitado} → ${c.palavra}`).join(" · ")));
  }
  if (analise.problemas.length) {
    caixa.append(el("ul", {}, analise.problemas.map((p) =>
      el("li", {}, `Palavra ${p.posicao}: "${p.digitado}" não existe na lista.`,
        p.sugestoes.length ? ` Talvez: ${p.sugestoes.join(", ")}?` : " Nenhuma parecida encontrada."))));
  }
  $("#abrir").disabled = !analise.ok;
}
campoFrase.addEventListener("input", mostrarAnalise);

$("#tem-senha").addEventListener("change", (e) => { $("#bloco-senha").hidden = !e.target.checked; mostrarAvisosSenha(); });
$("#ver-senha").addEventListener("change", (e) => (campoSenha.type = e.target.checked ? "text" : "password"));
function mostrarAvisosSenha() {
  const lista = $("#avisos-senha");
  lista.replaceChildren(...avisosSenhaExtra(senhaAtual()).map((a) => el("li", {}, a)));
}
campoSenha.addEventListener("input", mostrarAvisosSenha);

function listaEnderecos(enderecos) {
  return el("ol", { class: "enderecos", start: "0" }, enderecos.map((e) =>
    el("li", {}, el("code", {}, e.endereco), " ", botaoCopiar(e.endereco), el("span", { class: "caminho" }, e.caminho))));
}

$("#abrir").onclick = () => {
  if (!analise?.ok) return;
  const saida = $("#resultado");
  saida.replaceChildren(el("p", {}, "Calculando…"));
  setTimeout(() => {
    const c = abrirCarteira({
      frase: analise.frase, senhaExtra: senhaAtual(), rede: $("input[name=rede]:checked").value,
      conta: Number($("#conta").value) || 0, quantidade: Number($("#quantidade").value) || 5,
    });
    saida.replaceChildren(
      el("div", { class: "cartao destaque" },
        el("h3", {}, "Impressão digital desta carteira"),
        el("p", { class: "digital" }, c.impressaoDigital),
        el("p", { class: "pequeno" },
          "Ela muda se qualquer palavra ou a senha extra estiver diferente. Se o dono anotou uma impressão digital no papel, " +
          "compare: se for igual, as palavras e a senha extra estão certas.")),
      el("h3", {}, c.rede === "teste" ? "Bitcoin (rede de teste, sem valor)" : "Bitcoin"),
      el("p", { class: "pequeno" }, "Cada tipo de endereço é uma \"gaveta\" diferente da mesma frase. Procure o saldo em todas."),
      ...c.bitcoin.map((t) => el("div", { class: "cartao" },
        el("h4", {}, t.nome, el("span", { class: "etiqueta" }, `começa com ${t.comeca}`)),
        listaEnderecos(t.enderecos),
        el("details", {}, el("summary", {}, "Para usar em outra carteira só para olhar o saldo (avançado)"),
          el("p", { class: "pequeno" }, "Chave pública da conta (não dá acesso ao dinheiro, só mostra o saldo):"),
          el("p", {}, el("code", { class: "quebra" }, t.chaveConta), " ", botaoCopiar(t.chaveConta)),
          el("p", { class: "pequeno" }, "Descritores (Sparrow, Bitcoin Core):"),
          el("p", {}, el("code", { class: "quebra" }, t.descritores.recebimento), " ", botaoCopiar(t.descritores.recebimento)),
          el("p", {}, el("code", { class: "quebra" }, t.descritores.troco), " ", botaoCopiar(t.descritores.troco))))),
      el("h3", {}, "Polygon (BRLS), Ethereum e outras redes EVM"),
      el("p", { class: "pequeno" }, "O mesmo endereço vale em todas as redes EVM. O saldo de BRLS fica na rede Polygon."),
      ...c.evm.map((p) => el("div", { class: "cartao" }, el("h4", {}, p.nome),
        p.id === "evm-ledger" ? el("p", { class: "pequeno" }, "O primeiro endereço é igual ao do padrão acima. Isso é normal.") : null,
        listaEnderecos(p.enderecos))),
    );
  }, 30);
};

// ---------------------------------------------------------------- aba 2: conferir
$("#procurar").onclick = () => {
  const saida = $("#resultado-procura");
  if (!analise?.ok) {
    saida.replaceChildren(el("p", { class: "retorno alerta" }, "Primeiro digite uma frase válida na aba \"Abrir minhas palavras\"."));
    return;
  }
  saida.replaceChildren(el("p", {}, "Procurando…"));
  setTimeout(() => {
    const r = procurarEndereco({ frase: analise.frase, senhaExtra: senhaAtual(), alvo: $("#alvo").value });
    if (!r.reconhecido) {
      saida.replaceChildren(el("p", { class: "retorno alerta" }, "Isso não parece um endereço de Bitcoin (1…, 3…, bc1…) nem EVM (0x…)."));
    } else if (r.achados.length) {
      saida.replaceChildren(el("div", { class: "retorno bom" },
        el("p", {}, "✓ Este endereço pertence a esta frase" + (senhaAtual() ? " com esta senha extra." : " (sem senha extra).")),
        el("ul", {}, r.achados.map((a) => el("li", {}, `${a.tipo}: `, el("code", {}, a.caminho), a.troco ? " (endereço de troco)" : "")))));
    } else {
      saida.replaceChildren(el("div", { class: "retorno alerta" },
        el("p", {}, `✗ Não encontrado (${r.testados} endereços testados).`),
        el("ul", {},
          el("li", {}, "A senha extra está exatamente igual? (maiúsculas, espaços, acentos)"),
          el("li", {}, "A frase tem senha extra e ela não foi marcada? Ou foi marcada sem precisar?"),
          el("li", {}, "O endereço é de outra frase?"))));
    }
  }, 30);
};

// ---------------------------------------------------------------- aba 3: criar
$("#gerar").onclick = () => {
  const frase = gerarFrase($("#idioma-novo").value, Number($("#tamanho-novo").value));
  const palavras = frase.split(" ");
  $("#frase-nova").replaceChildren(
    el("ol", { class: "grade" }, palavras.map((p) => el("li", {}, p))),
    el("p", { class: "retorno alerta" },
      "Anote à mão, no papel, na ordem, com os números. Não tire foto, não copie para o celular, não salve em arquivo. " +
      "Depois, use a aba \"Abrir minhas palavras\" para conferir o que você anotou."),
  );
};
$("#apagar-nova").onclick = () => $("#frase-nova").replaceChildren();

// ---------------------------------------------------------------- limpar tudo
$("#limpar").onclick = () => {
  campoFrase.value = ""; campoSenha.value = ""; $("#alvo").value = "";
  $("#tem-senha").checked = false; $("#bloco-senha").hidden = true;
  ["#resultado", "#resultado-procura", "#retorno-frase", "#avisos-senha", "#frase-nova"].forEach((s) => $(s).replaceChildren());
  $("#retorno-frase").className = "retorno"; analise = null; $("#abrir").disabled = true;
  abrirAba("aba-abrir");
};

$("#versao").textContent = VERSAO;
document.documentElement.dataset.pronto = "1";
