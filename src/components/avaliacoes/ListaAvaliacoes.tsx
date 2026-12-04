"use client";

import { useState, useTransition } from "react";
import { apagarAvaliacao, denunciarAvaliacao } from "@/app/(app)/avaliacoes/acoes";
import type { Aspecto, AvaliacaoPublica } from "@/lib/avaliacoes";
import { formatarNota } from "@/lib/notas";

const formatarData = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { month: "short", year: "numeric", timeZone: "America/Sao_Paulo" });

function Item({ a, aspectos }: { a: AvaliacaoPublica; aspectos: Aspecto[] }) {
  const [denunciada, setDenunciada] = useState(false);
  const [ocupado, iniciar] = useTransition();
  return (
    <li className="rounded-2xl border border-grid bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p>
          <strong className="font-display text-xl text-ink">{formatarNota(a.media)}</strong>
          <span className="ml-2 text-sm text-suave">
            {a.minha ? "Sua avaliação" : "Anônimo"} · {formatarData(a.data)}
            {a.codigo && ` · ${a.codigo}`}
          </span>
        </p>
        {a.minha ? (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => iniciar(() => apagarAvaliacao(a.id))}
            className="text-sm text-suave underline underline-offset-4 hover:text-alerta"
          >
            Apagar
          </button>
        ) : (
          <button
            type="button"
            disabled={denunciada || ocupado}
            onClick={() =>
              iniciar(async () => {
                const r = await denunciarAvaliacao(a.id);
                if (r.ok) setDenunciada(true);
              })
            }
            className="text-sm text-suave underline underline-offset-4 hover:text-alerta disabled:no-underline"
          >
            {denunciada ? "Denúncia enviada" : "Denunciar"}
          </button>
        )}
      </div>
      {a.escondida && (
        <p className="mt-2 rounded-lg bg-alerta/10 px-3 py-2 text-sm text-alerta">
          A moderação escondeu esta avaliação. Só você a vê.
        </p>
      )}
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-suave">
        {aspectos.map((x) => (
          <li key={x.chave}>
            {x.nome}: <span className="font-bold text-texto">{a.notas[x.chave]}</span>
          </li>
        ))}
      </ul>
      {a.comentario && <p className="mt-3 whitespace-pre-line">{a.comentario}</p>}
    </li>
  );
}

export function ListaAvaliacoes({ avaliacoes, aspectos }: { avaliacoes: AvaliacaoPublica[]; aspectos: Aspecto[] }) {
  if (!avaliacoes.length) return null;
  return (
    <ul className="grid gap-3">
      {avaliacoes.map((a) => (
        <Item key={a.id} a={a} aspectos={aspectos} />
      ))}
    </ul>
  );
}
