"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { adicionarProfessor, type EstadoProfessor } from "@/app/(app)/avaliacoes/acoes";

const inicial: EstadoProfessor = { erro: null };

export function FormularioProfessor({ sugestao }: { sugestao: string }) {
  const [estado, acao, enviando] = useActionState(adicionarProfessor, inicial);
  const router = useRouter();
  useEffect(() => {
    if (estado.id) router.push(`/professores/${estado.id}`);
  }, [estado, router]);

  return (
    <form action={acao} className="grid gap-2 sm:flex sm:items-end">
      <label className="flex-1 text-sm font-bold">
        Nome completo do professor
        <input
          name="nome"
          defaultValue={sugestao}
          maxLength={80}
          required
          className="mt-1 w-full rounded-lg border border-grid bg-paper px-3 py-2 text-base"
        />
      </label>
      <button
        disabled={enviando}
        className="rounded-lg border border-ink px-4 py-2 font-bold text-ink hover:bg-ink/5 disabled:opacity-60"
      >
        {enviando ? "Adicionando…" : "Adicionar"}
      </button>
      {estado.erro && <p role="alert" className="text-sm font-bold text-alerta sm:basis-full">{estado.erro}</p>}
    </form>
  );
}
