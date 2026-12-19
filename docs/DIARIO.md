# Diário de bordo da Carteira SOS

Registro do que foi feito e decidido, em ordem. Entradas novas vão no fim.

---

## 19/12/2026: nascimento e versão 0.1

**Contexto.** A ideia nasceu no projeto `compressor`: gravar no Bitcoin uma carteira de emergência que funcione se todos os aplicativos falharem, para **Bitcoin** e **BRLS**. O Robert criou este repositório e pediu a primeira versão, chamada por ele de "nossa ferramenta master": se algo acontecer com ele, os próprios softwares dele precisam ser suficientes para ajudar alguém a recuperar os fundos (os dele ou os da própria pessoa). Também pediu instruções para guardar junto com o caderno de frases, e que nada prejudique a licença MIT.

**O que foi feito.**
- **Licenças auditadas:** `@noble/curves`, `@noble/hashes`, `@scure/base`, `@scure/bip32`, `@scure/bip39`, todas MIT. Versões fixadas e duplicatas eliminadas (uma cópia de cada biblioteca).
- **Núcleo** (`src/nucleo.js`): leitura da frase como se escreve no papel (números, acentos, 4 primeiras letras), detecção de idioma, sugestões para palavras erradas, senha extra, endereços Bitcoin (Taproot, SegWit nativo, SegWit compatível, Legado; principal e teste), EVM (2 padrões), impressão digital, chaves de conta, descritores com checksum, busca de endereço conhecido, criação de frase.
- **Tela** (`src/tela.js`, `src/pagina.html`, `src/estilo.css`): 5 abas, incluindo "Ajuda para quem vai recuperar". Bloqueio de internet por Content-Security-Policy e aviso quando o aparelho está conectado.
- **Build** (`build.mjs`): um único `dist/carteira-sos.html` (149 KB; 46,5 KB comprimido), reproduzível, com SHA-256 e com os avisos de licença embutidos.
- **Testes:**
  - 13 testes com vetores oficiais (BIP-39 com senha "TREZOR", primeiros endereços dos BIP-44/49/84/86, zpub do BIP-84, checksum do BIP-380): todos passam.
  - Conferência cruzada com a biblioteca Python `bip_utils`: 16 frases aleatórias, 288 endereços, impressões digitais e chaves de conta **idênticos**.
  - A lista de palavras em português é **idêntica** à da carteira do xBRL (2.048 palavras).
  - Teste no Chrome real: internet bloqueada (nenhum pedido de rede saiu da página), leitura, endereços, senha extra, conferência, criação, limpeza; nenhum erro de JavaScript.
- **Documentos:** `README.md`, `docs/PLANO.md`, `docs/CARTA-DE-RECUPERACAO.md`.

**Problemas encontrados e corrigidos.**
- Na busca de endereço EVM, os dois padrões coincidem no índice 0 e o resultado vinha repetido: agora cada caminho é testado uma vez só.
- Na tela, listas de cartões apareciam como "[object HTMLDivElement]": corrigido.
- O teste de navegador usava um recurso que executa texto como código, e a própria página bloqueou (prova de que a proteção funciona). O teste foi reescrito sem isso.

**Decisões.**
1. Versão 0 é **só leitura**: nenhuma chave privada é mostrada ou exportada.
2. Mostrar **todos os caminhos comuns** em vez de pedir ao usuário que saiba qual carteira gerou a frase.
3. Recomendar, na carta de recuperação, anotar **um endereço de recebimento** de cada carteira (tirado do app que já se usa, sem digitar as palavras em lugar nenhum) para quem for recuperar conferir pela aba 2.
4. Não publicar no GitHub Pages por enquanto: uma página online convida a digitar palavras com a internet ligada. O caminho é **baixar o arquivo** e abrir desconectado.

**Próximo passo.** O Robert testa a versão 0 com a frase de exemplo e diz o que ficou confuso. Depois: versão 0.2 (celular, impressão da carta) e planejamento da 1.0 (assinar offline, na rede de teste).
