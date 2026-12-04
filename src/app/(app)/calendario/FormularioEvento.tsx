"use client";

import { useActionState, useEffect, useRef } from "react";
import { adicionarEvento, type EstadoEvento } from "./acoes";

const inicial: EstadoEvento = { erro: null };

export function FormularioEvento({ materias }: { materias: { codigo: string; nome: string }[] }) {
  const [estado, acao, enviando] = useActionState(adicionarEvento, inicial);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.ok) form.current?.reset();
  }, [estado]);

  const campo = "mt-1 w-full rounded-lg border border-grid bg-paper px-3 py-2 text-base";

  return (
    <form ref={form} action={acao} className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-bold">
        Matéria
        <select name="codigo" className={campo} defaultValue="">
          <option value="">Sem matéria</option>
          {materias.map((m) => (
            <option key={m.codigo} value={m.codigo}>
              {m.codigo} · {m.nome}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-bold">
        Tipo
        <select name="tipo" className={campo} defaultValue="prova">
          <option value="prova">Prova</option>
          <option value="entrega">Entrega</option>
          <option value="outro">Outro</option>
        </select>
      </label>
      <label className="text-sm font-bold sm:col-span-2">
        Nome
        <input name="titulo" placeholder="P1" maxLength={120} className={campo} required />
      </label>
      <label className="text-sm font-bold">
        Data
        <input name="data" type="date" className={campo} required />
      </label>
      <label className="text-sm font-bold">
        Horário <span className="font-normal text-suave">(opcional)</span>
        <input name="hora" type="time" className={campo} />
      </label>
      {estado.erro && <p role="alert" className="text-sm font-bold text-alerta sm:col-span-2">{estado.erro}</p>}
      {estado.ok && <p role="status" className="text-sm text-ink sm:col-span-2">Adicionado ao calendário.</p>}
      <button
        type="submit"
        disabled={enviando}
        className="rounded-lg bg-ink px-4 py-2.5 font-bold text-white hover:bg-[#14205a] disabled:opacity-60 sm:col-span-2 sm:justify-self-start"
      >
        {enviando ? "Adicionando…" : "Adicionar ao calendário"}
      </button>
    </form>
  );
}
