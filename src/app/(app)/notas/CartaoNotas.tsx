"use client";

import { useState, useTransition } from "react";
import { formatarNota, MEDIA_APROVACAO, resumoNotas, type ItemNota } from "@/lib/notas";
import { salvarNotas } from "./acoes";

type Linha = { chave: number; nome: string; peso: string; nota: string };

const paraTexto = (n: number | null) => (n === null ? "" : String(n).replace(".", ","));
const paraNumero = (s: string) => {
  const limpo = s.trim().replace(",", ".");
  if (!limpo) return null;
  const n = Number(limpo);
  return Number.isFinite(n) ? n : NaN;
};

let proximaChave = 1;
const novaLinha = (i: ItemNota): Linha => ({
  chave: proximaChave++,
  nome: i.nome,
  peso: paraTexto(i.peso),
  nota: paraTexto(i.nota),
});

export function CartaoNotas({
  codigo,
  nome,
  itensIniciais,
}: {
  codigo: string;
  nome: string;
  itensIniciais: ItemNota[];
}) {
  const [linhas, setLinhas] = useState(() => itensIniciais.map(novaLinha));
  const [editando, setEditando] = useState(false);
  const [mudou, setMudou] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [salvando, iniciar] = useTransition();

  const itens: ItemNota[] = linhas.map((l) => ({
    nome: l.nome,
    peso: paraNumero(l.peso) ?? 0,
    nota: paraNumero(l.nota),
  }));
  const invalido = itens.some((i) => Number.isNaN(i.peso) || Number.isNaN(i.nota as number));
  const { parcial, final, precisa, faltam } = resumoNotas(
    itens.filter((i) => !Number.isNaN(i.peso) && !Number.isNaN(i.nota as number)),
  );

  function mudar(chave: number, campo: "nome" | "peso" | "nota", valor: string) {
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, [campo]: valor } : l)));
    setMudou(true);
    setSalvo(false);
  }

  function salvar() {
    setErro(null);
    if (invalido) return setErro("Use só números nas notas e nos pesos (por exemplo 7,5).");
    iniciar(async () => {
      const r = await salvarNotas(codigo, itens);
      if (r.erro) setErro(r.erro);
      else {
        setMudou(false);
        setSalvo(true);
        setEditando(false);
      }
    });
  }

  const campo = "w-full rounded-lg border border-grid bg-paper px-2 py-1.5 text-base";
  const situacao =
    final !== null ? (
      <span className={final >= MEDIA_APROVACAO ? "text-ink" : "text-alerta"}>
        {final >= MEDIA_APROVACAO ? "Aprovado" : "Abaixo de 5,0"}
      </span>
    ) : precisa === null ? null : precisa <= 0 ? (
      <span className="text-ink">Já garantiu 5,0</span>
    ) : precisa > 10 ? (
      <span className="text-alerta">Não dá mais para chegar a 5,0 só com o que falta</span>
    ) : (
      <span>
        Precisa de <strong>{formatarNota(precisa)}</strong> {faltam > 1 ? "em média no que falta" : "no que falta"}
      </span>
    );

  return (
    <article className="rounded-2xl border border-grid bg-white p-4 sm:p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-ink">
          <span className="font-mono text-sm text-suave">{codigo}</span> {nome}
        </h2>
        <p className="text-right">
          <span className="text-sm text-suave">{final !== null ? "Média final" : "Média parcial"} </span>
          <strong className="font-display text-2xl text-ink">
            {final !== null ? formatarNota(final) : parcial !== null ? formatarNota(parcial) : "—"}
          </strong>
        </p>
      </header>

      <table className="mt-3 w-full text-left">
        <thead className="text-xs text-suave">
          <tr>
            <th className="pb-1 font-normal">Item</th>
            <th className="w-20 pb-1 font-normal">Peso</th>
            <th className="w-24 pb-1 font-normal">Nota</th>
            {editando && <th className="w-10" />}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.chave}>
              <td className="py-1 pr-2">
                {editando ? (
                  <input aria-label="Nome do item" value={l.nome} maxLength={40} onChange={(e) => mudar(l.chave, "nome", e.target.value)} className={campo} />
                ) : (
                  l.nome
                )}
              </td>
              <td className="py-1 pr-2">
                {editando ? (
                  <input aria-label={`Peso de ${l.nome}`} inputMode="decimal" value={l.peso} onChange={(e) => mudar(l.chave, "peso", e.target.value)} className={campo} />
                ) : (
                  <span className="text-suave">{l.peso}</span>
                )}
              </td>
              <td className="py-1">
                <input
                  aria-label={`Nota de ${l.nome}`}
                  inputMode="decimal"
                  placeholder="—"
                  value={l.nota}
                  onChange={(e) => mudar(l.chave, "nota", e.target.value)}
                  className={campo}
                />
              </td>
              {editando && (
                <td className="py-1 pl-1">
                  <button
                    type="button"
                    aria-label={`Remover ${l.nome}`}
                    onClick={() => {
                      setLinhas((ls) => ls.filter((x) => x.chave !== l.chave));
                      setMudou(true);
                    }}
                    className="h-9 w-9 rounded-lg text-suave hover:bg-alerta/10 hover:text-alerta"
                  >
                    ✕
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {situacao && <p className="mt-3 text-sm">{situacao}</p>}
      {erro && <p role="alert" className="mt-2 text-sm font-bold text-alerta">{erro}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        {editando ? (
          <button
            type="button"
            onClick={() => {
              setLinhas((ls) => [...ls, novaLinha({ nome: `Item ${ls.length + 1}`, peso: 1, nota: null })]);
              setMudou(true);
            }}
            className="rounded-lg border border-grid px-3 py-2 hover:bg-ink/5"
          >
            + Adicionar prova ou trabalho
          </button>
        ) : (
          <button type="button" onClick={() => setEditando(true)} className="rounded-lg border border-grid px-3 py-2 hover:bg-ink/5">
            Editar fórmula
          </button>
        )}
        {mudou && (
          <button
            type="button"
            onClick={salvar}
            disabled={salvando}
            className="rounded-lg bg-ink px-4 py-2 font-bold text-white hover:bg-[#14205a] disabled:opacity-60"
          >
            {salvando ? "Salvando…" : "Salvar"}
          </button>
        )}
        {salvo && !mudou && <span role="status" className="text-suave">Salvo.</span>}
      </div>
    </article>
  );
}
