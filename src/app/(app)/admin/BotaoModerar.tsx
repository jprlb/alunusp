"use client";

import { useTransition } from "react";
import { esconderAvaliacao } from "@/app/(app)/avaliacoes/acoes";

export function BotaoModerar({ id, escondida }: { id: number; escondida: boolean }) {
  const [ocupado, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={ocupado}
      onClick={() => iniciar(() => esconderAvaliacao(id, !escondida))}
      className={`rounded-lg px-3 py-2 text-sm font-bold disabled:opacity-60 ${
        escondida ? "border border-ink text-ink" : "bg-alerta text-white"
      }`}
    >
      {escondida ? "Mostrar de novo" : "Esconder"}
    </button>
  );
}
