"use client";

import { useActionState } from "react";
import { salvarAvaliacao, type EstadoAvaliacao } from "@/app/(app)/avaliacoes/acoes";
import type { Aspecto, TipoAvaliacao } from "@/lib/avaliacoes";

const inicial: EstadoAvaliacao = { erro: null };

export function FormularioAvaliacao({
  tipo,
  alvo,
  aspectos,
  atual,
  materias,
}: {
  tipo: TipoAvaliacao;
  alvo: string;
  aspectos: Aspecto[];
  atual: { notas: Record<string, number>; comentario: string | null; codigo: string | null } | null;
  materias?: { codigo: string; nome: string }[];
}) {
  const [estado, acao, enviando] = useActionState(salvarAvaliacao, inicial);
  const campo = "mt-1 w-full rounded-lg border border-grid bg-paper px-3 py-2 text-base";

  return (
    <form action={acao} className="grid gap-5">
      <input type="hidden" name="tipo" value={tipo} />
      <input type="hidden" name="alvo" value={alvo} />

      {aspectos.map((a) => (
        <fieldset key={a.chave}>
          <legend className="font-bold">
            {a.nome} <span className="text-sm font-normal text-suave">· {a.dica}</span>
          </legend>
          <div className="mt-2 grid grid-cols-11 gap-1">
            {Array.from({ length: 11 }, (_, n) => (
              <label key={n} className="relative">
                <input
                  type="radio"
                  name={a.chave}
                  value={n}
                  required
                  defaultChecked={atual?.notas[a.chave] === n}
                  className="peer sr-only"
                />
                <span className="flex h-9 cursor-pointer items-center justify-center rounded-lg border border-grid bg-white text-sm tabular-nums peer-checked:border-ink peer-checked:bg-ink peer-checked:font-bold peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-ink">
                  {n}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      {tipo === "professor" && (
        <label className="text-sm font-bold">
          Em qual matéria você teve aula? <span className="font-normal text-suave">(opcional)</span>
          <input
            name="codigo"
            list="materias-do-aluno"
            defaultValue={atual?.codigo ?? ""}
            placeholder="Código, por exemplo EAE0111"
            maxLength={8}
            className={`${campo} uppercase`}
          />
          <datalist id="materias-do-aluno">
            {materias?.map((m) => (
              <option key={m.codigo} value={m.codigo}>{m.nome}</option>
            ))}
          </datalist>
        </label>
      )}

      <label className="text-sm font-bold">
        Comentário <span className="font-normal text-suave">(opcional)</span>
        <textarea
          name="comentario"
          rows={4}
          maxLength={2000}
          defaultValue={atual?.comentario ?? ""}
          placeholder="Como foram as aulas, as provas, o que vale a pena saber antes de cursar…"
          className={campo}
        />
      </label>

      <p className="text-sm text-suave">
        Sua avaliação aparece sem seu nome nem seu username. Critique o ensino, não a pessoa: ataques
        pessoais são removidos (veja os termos).
      </p>
      {estado.erro && <p role="alert" className="text-sm font-bold text-alerta">{estado.erro}</p>}
      {estado.ok && <p role="status" className="text-sm text-ink">Avaliação salva. Obrigado!</p>}
      <button
        type="submit"
        disabled={enviando}
        className="justify-self-start rounded-lg bg-ink px-4 py-2.5 font-bold text-white hover:bg-[#14205a] disabled:opacity-60"
      >
        {enviando ? "Salvando…" : atual ? "Atualizar minha avaliação" : "Publicar avaliação"}
      </button>
    </form>
  );
}
