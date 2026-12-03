"use client";

import { useActionState } from "react";
import { salvarUsername, type EstadoUsername } from "./acoes";

const inicial: EstadoUsername = { erro: null };

export function FormularioUsername({ sugestao }: { sugestao: string }) {
  const [estado, acao, enviando] = useActionState(salvarUsername, inicial);

  return (
    <form action={acao} className="mt-8 rounded-2xl border border-grid bg-white p-5 sm:p-6">
      <label htmlFor="username" className="block text-sm font-bold">Username</label>
      <div className="mt-1 flex items-center rounded-lg border border-grid bg-paper focus-within:outline focus-within:outline-3 focus-within:outline-ink">
        <span className="pl-3 text-suave" aria-hidden>@</span>
        <input
          id="username"
          name="username"
          defaultValue={sugestao}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
          className="w-full bg-transparent px-1 py-2.5 text-base outline-none"
          required
        />
      </div>
      <p className="mt-2 text-xs text-suave">
        De 3 a 20 caracteres: letras minúsculas, números, ponto ou _. É assim que você aparece nas
        avaliações e nos fóruns.
      </p>
      {estado.erro && <p role="alert" className="mt-3 text-sm font-bold text-alerta">{estado.erro}</p>}
      <button
        type="submit"
        disabled={enviando}
        className="mt-5 w-full rounded-lg bg-ink px-4 py-3 font-bold text-white transition hover:bg-[#14205a] disabled:opacity-60"
      >
        {enviando ? "Salvando…" : "Continuar"}
      </button>
    </form>
  );
}
