# Carteira SOS 🆘

> Um **único arquivo HTML** que abre frases de recuperação de **Bitcoin** e de **BRLS / Polygon** sem depender de nenhum aplicativo, site, loja de apps ou servidor. Feito para o dia em que todo o resto falhar, inclusive para ajudar outra pessoa a recuperar fundos.

**Versão atual: 0.1.0 (somente leitura).** Ela mostra endereços; ela **não envia** dinheiro.

---

## Por que existe

Aplicativos somem, sites saem do ar, empresas fecham. A frase de recuperação (12 ou 24 palavras) continua valendo, mas é preciso um programa para transformá-la em endereços e, depois, em transações. A Carteira SOS é esse programa, num formato que dura:

- **Um arquivo só**, que abre em qualquer navegador, em qualquer computador, sem instalar nada.
- **Não consegue acessar a internet**: a página traz uma regra de segurança (Content-Security-Policy) que bloqueia qualquer conexão. Testado no Chrome.
- **Nada fica salvo**: sem cookies, sem armazenamento, sem histórico.
- **Padrões abertos** (BIP-39, 32, 44, 49, 84, 86): as mesmas palavras funcionam em qualquer carteira séria, e vice-versa.
- **Pequeno e auditável**, para ser gravado para sempre na blockchain do Bitcoin (fase futura).

## O que a versão 0 faz

| Recurso | Detalhe |
|---|---|
| Abrir frases | 12, 15, 18, 21 ou 24 palavras, em **português ou inglês** (o idioma é detectado sozinho) |
| Ler como no papel | Aceita números ("1.", "2)"), acentos, maiúsculas e quebras de linha. **4 primeiras letras** bastam para cada palavra |
| Apontar erros | Diz qual palavra não existe e sugere as parecidas; avisa se a ordem/combinação não fecha |
| Senha extra | Aceita a "25ª palavra" (passphrase), com avisos sobre espaços e acentos |
| Endereços Bitcoin | Taproot (`bc1p`), SegWit nativo (`bc1q`), SegWit compatível (`3`), Legado (`1`), na rede principal e na de teste |
| Endereços EVM | Padrão da carteira do xBRL / MetaMask (`m/44'/60'/0'/0/N`) e padrão Ledger Live (`m/44'/60'/N'/0/0`). O mesmo endereço vale para Polygon (BRLS) |
| Impressão digital | Código de 8 caracteres que muda se qualquer palavra ou a senha extra estiver diferente |
| Conferir um endereço | Cola um endereço conhecido e a página diz se ele pertence à frase (e em que caminho) |
| Só olhar o saldo | Chaves públicas de conta (xpub/ypub/zpub) e descritores para carteiras "somente leitura" |
| Criar frase nova | Sorteia 12 ou 24 palavras com o gerador seguro do aparelho |
| Ajuda embutida | Passo a passo para quem vai recuperar, com os cuidados contra golpes |

## Como usar (passo a passo)

1. **Baixe o arquivo:** abra [`dist/carteira-sos.html`](dist/carteira-sos.html) aqui no GitHub e clique no botão **"Download raw file"** (ícone de seta para baixo, no canto direito).
2. **Confira se o arquivo é o original** (opcional, recomendado): compare a impressão SHA-256 do arquivo com a de [`dist/SHA256SUMS.txt`](dist/SHA256SUMS.txt).
   - Windows: abra o PowerShell na pasta do arquivo e digite `Get-FileHash carteira-sos.html`
   - Linux/Mac: `sha256sum carteira-sos.html`
3. **Desconecte a internet** antes de digitar palavras **de verdade**.
4. Abra o arquivo com dois cliques. Ele abre no navegador.
5. Siga as abas: **1. Abrir minhas palavras**, **2. Conferir um endereço**.
6. No fim, clique em **Limpar tudo** e feche a página.

> ⚠️ **Nunca** digite palavras de verdade com a internet ligada, nem num site, nem num aplicativo de mensagem. O ideal é um computador limpo (por exemplo, um notebook antigo só para isso). Para testar, use a frase pública de exemplo: `abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about`.

## Testes

| Teste | Como rodar | O que garante |
|---|---|---|
| Vetores oficiais | `npm test` | 13 testes: resultados idênticos aos exemplos oficiais dos BIP-39, 44, 49, 84, 86 e 380, além da leitura da frase |
| Conferência cruzada | `node tests/gerar-cruzado.mjs > /tmp/c.json && python3 tests/conferir_cruzado.py /tmp/c.json` | Frases aleatórias (PT/EN, 12/24, com e sem senha extra, rede principal e de teste) dão **os mesmos endereços** que a biblioteca Python independente `bip_utils` (288 endereços) |
| Navegador real | `python3 tests/navegador.py /caminho/do/chrome` | No Chrome: internet bloqueada, leitura, endereços, senha extra, conferência, criação e limpeza; nenhum erro de JavaScript |

## Como gerar o arquivo a partir do código

```bash
npm install        # baixa as bibliotecas nas versões exatas do package-lock.json
npm run build      # gera dist/carteira-sos.html e dist/SHA256SUMS.txt
```

O build é **reproduzível**: o mesmo código gera sempre o mesmo arquivo, com o mesmo SHA-256.

## Licenças

- Carteira SOS: **MIT** (ver [LICENSE](LICENSE)).
- Bibliotecas embutidas, **todas MIT**: `@noble/curves`, `@noble/hashes`, `@scure/base`, `@scure/bip32`, `@scure/bip39`. O build **recusa** montar o arquivo se alguma delas deixar de ser MIT, e os avisos de licença de cada uma vão dentro do próprio HTML (aba "Sobre" → "Licenças").
- Ferramenta de build (`esbuild`, MIT) e de teste (`bip_utils`, MIT; Playwright, Apache-2.0) **não vão** para dentro do arquivo final.

## Documentação

| Arquivo | O que tem |
|---|---|
| [docs/PLANO.md](docs/PLANO.md) | Versões, modelo de segurança e o que vem depois |
| [docs/CARTA-DE-RECUPERACAO.md](docs/CARTA-DE-RECUPERACAO.md) | Modelo de carta para guardar junto com as frases, para quem for recuperar |
| [docs/DIARIO.md](docs/DIARIO.md) | Diário de bordo: o que foi feito e decidido |

Projeto irmão: [compressor](https://github.com/digitalrobertlima/compressor), onde nasceu a ideia e onde está o estudo de como gravar este arquivo no Bitcoin.
