// Gera frases aleatórias e os endereços calculados pela Carteira SOS, para conferência com outra implementação.
import { gerarFrase, abrirCarteira } from "../src/nucleo.js";
const casos = [];
for (const idioma of ["pt", "en"]) for (const n of [12, 24]) for (const senhaExtra of ["", "Senha Extra çõ 9"]) for (const rede of ["principal", "teste"]) {
  const frase = gerarFrase(idioma, n);
  const c = abrirCarteira({ frase, senhaExtra, rede, conta: 0, quantidade: 3 });
  casos.push({ idioma, frase, senhaExtra, rede, carteira: c });
}
process.stdout.write(JSON.stringify(casos));
