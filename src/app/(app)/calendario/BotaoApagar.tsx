"use client";

import { useTransition } from "react";
import { apagarEvento } from "./acoes";

export function BotaoApagar({ id, titulo }: { id: number; titulo: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      onClick={() => iniciar(() => apagarEvento(id))}
      disabled={pendente}
      aria-label={`Apagar ${titulo}`}
      className="text-xs text-suave underline underline-offset-4 hover:text-alerta disabled:opacity-50"
    >
      {pendente ? "Apagando…" : "Apagar"}
    </button>
  );
}
