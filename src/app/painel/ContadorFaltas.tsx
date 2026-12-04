"use client";

import { useOptimistic, useState, useTransition } from "react";
import { desfazerFalta, marcarFalta } from "./acoes";

export function ContadorFaltas({
  codigo,
  nome,
  faltas,
  limite,
}: {
  codigo: string;
  nome: string;
  faltas: number;
  limite: number | null;
}) {
  const [pendente, iniciar] = useTransition();
  const [otimista, ajustar] = useOptimistic(faltas, (atual, delta: number) => Math.max(0, atual + delta));
  const [erro, setErro] = useState<string | null>(null);

  function mudar(delta: 1 | -1) {
    setErro(null);
    iniciar(async () => {
      ajustar(delta);
      try {
        await (delta === 1 ? marcarFalta(codigo) : desfazerFalta(codigo));
      } catch (e) {
        setErro((e as Error).message);
      }
    });
  }

  const passou = limite !== null && otimista > limite;
  const restam = limite !== null ? Math.max(0, limite - otimista) : null;

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => mudar(-1)}
          disabled={pendente || otimista === 0}
          aria-label={`Desfazer uma falta em ${nome}`}
          className="h-9 w-9 rounded-lg border border-grid text-lg font-bold text-ink hover:bg-ink/5 disabled:opacity-40"
        >
          −
        </button>
        <p className="min-w-[6.5rem] text-center" aria-live="polite">
          <span className={`text-lg font-bold ${passou ? "text-alerta" : "text-ink"}`}>{otimista}</span>
          <span className="text-suave">{limite !== null ? `/${limite}` : ""} faltas</span>
        </p>
        <button
          type="button"
          onClick={() => mudar(1)}
          disabled={pendente}
          className="h-9 rounded-lg bg-ink px-3 text-sm font-bold text-white hover:bg-[#14205a] disabled:opacity-60"
        >
          + Faltei
        </button>
      </div>
      <p className="text-xs text-suave">
        {limite === null
          ? "Limite indisponível para esta matéria"
          : passou
            ? "Você passou do limite de faltas"
            : `Ainda pode faltar ${restam} ${restam === 1 ? "aula" : "aulas"}`}
      </p>
      {erro && <p role="alert" className="text-xs font-bold text-alerta">{erro}</p>}
    </div>
  );
}
