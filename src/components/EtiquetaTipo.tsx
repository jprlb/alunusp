const ESTILO = {
  prova: "bg-alerta/10 text-alerta",
  entrega: "bg-marca/40 text-texto",
  outro: "bg-grid text-suave",
} as const;
const NOME = { prova: "Prova", entrega: "Entrega", outro: "Outro" } as const;

export type TipoEvento = keyof typeof ESTILO;

export function EtiquetaTipo({ tipo }: { tipo: TipoEvento }) {
  return <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${ESTILO[tipo]}`}>{NOME[tipo]}</span>;
}

export const corDoPonto = { prova: "bg-alerta", entrega: "bg-marca", outro: "bg-suave" } as const;
