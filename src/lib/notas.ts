// Cálculo da média de uma matéria: soma(nota × peso) ÷ soma(pesos).
export const MEDIA_APROVACAO = 5;

export type ItemNota = { nome: string; peso: number; nota: number | null };

export const ITENS_PADRAO: ItemNota[] = [
  { nome: "P1", peso: 1, nota: null },
  { nome: "P2", peso: 1, nota: null },
];

export function resumoNotas(itens: ItemNota[]) {
  const validos = itens.filter((i) => i.peso > 0);
  const pesoTotal = validos.reduce((s, i) => s + i.peso, 0);
  const lancados = validos.filter((i) => i.nota !== null);
  const pesoLancado = lancados.reduce((s, i) => s + i.peso, 0);
  const pontos = lancados.reduce((s, i) => s + (i.nota as number) * i.peso, 0);
  const pesoFaltando = pesoTotal - pesoLancado;

  // Média só com o que já saiu (parcial) e, se faltar algo, a nota que precisa
  // tirar em média no resto para fechar com 5,0.
  const parcial = pesoLancado > 0 ? pontos / pesoLancado : null;
  const final = pesoFaltando === 0 && pesoTotal > 0 ? pontos / pesoTotal : null;
  const precisa = pesoFaltando > 0 ? (MEDIA_APROVACAO * pesoTotal - pontos) / pesoFaltando : null;

  return { parcial, final, precisa, faltam: validos.length - lancados.length };
}

export const formatarNota = (n: number) =>
  (Math.round(n * 100) / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
