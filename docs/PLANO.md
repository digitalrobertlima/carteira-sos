# Plano da Carteira SOS

> Documento vivo. Criado em 19/12/2026.
> Origem: projeto [compressor](https://github.com/digitalrobertlima/compressor), documento `docs/CARTEIRA-IMUTAVEL.md` (mapa de riscos e decisões).

## Objetivo

Uma carteira de emergência para **Bitcoin** e **BRLS (Polygon)** que funcione **mesmo se todos os aplicativos do mundo falharem**: um arquivo HTML único, pequeno, auditável e, no fim, **gravado para sempre na blockchain do Bitcoin**. Serve ao dono e a quem for recuperar no lugar dele.

## Regras de segurança (valem para todas as versões)

1. **Sem internet por construção.** A página bloqueia qualquer conexão (Content-Security-Policy `default-src 'none'`). Até `eval` é bloqueado.
2. **Nada é salvo.** Sem localStorage, cookies ou arquivos.
3. **Sem HTML a partir do que é digitado.** A tela é montada elemento por elemento (`textContent`), nunca com `innerHTML` de dados do usuário.
4. **Somente bibliotecas MIT, auditadas e populares** (`@noble`, `@scure`). O build recusa outra licença.
5. **Build reproduzível** e SHA-256 publicado, para qualquer um conferir que o arquivo é o original.
6. **Testes em três camadas:** vetores oficiais, conferência com implementação independente (Python), navegador real.
7. **Nada pessoal no repositório** (ele é público): nenhum dado sobre como ou onde o dono guarda as chaves.
8. **Tudo novo começa na rede de teste.** Gravação na rede principal só com aprovação explícita do Robert.

## Versões

| Versão | O que entra | Estado |
|---|---|---|
| **0.1 (só leitura)** | Abrir frases 12–24 PT/EN, senha extra, endereços BTC (4 tipos) e EVM (2 padrões), impressão digital, conferir endereço, chaves para "só olhar", criar frase, ajuda | ✅ 19/12/2026 |
| 0.2 | Ajustes de usabilidade depois do primeiro uso real; tela de celular; impressão da carta de recuperação | Próxima |
| 1.0 (assinar) | Montar e **assinar offline**: transferência de BTC (PSBT), transferência de BRLS e o pedido `transferWithGas` (sem POL). Saída como texto e QR code, para transmitir por qualquer nó | Planejada, **só na rede de teste** primeiro |
| 1.x | Gravar como inscrição na **testnet** pelo laboratório do xBRL | Planejada |
| 2.0 | Revisão independente do código e gravação **na rede principal** do Bitcoin | Só com aprovação |

## Tamanho e custo de gravação

| Versão | HTML | Comprimido (brotli) | Inscrição a 1 sat/vB* |
|---|---|---|---|
| 0.1 | 149 KB | 46,5 KB | ~11,9 mil sats ≈ R$ 31 |

\* Mesma cotação do laboratório do xBRL (≈ R$ 0,0026 por sat). O que pesa: as **duas** listas de 2.048 palavras (PT e EN) e as bibliotecas de criptografia. Otimização possível depois: gravar as bibliotecas uma vez e reaproveitá-las por inscrição recursiva.

## Pendências

- Testar no celular (Android/iPhone) e em navegadores antigos.
- Definir como a v1.0 transmite transações (lista de RPCs públicos da Polygon; para Bitcoin, nó próprio Floresta no PC quando ele existir).
