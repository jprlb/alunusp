import type { Aspecto, Resumo } from "@/lib/avaliacoes";
import { formatarNota } from "@/lib/notas";

export function ResumoAvaliacoes({ resumo, aspectos }: { resumo: Resumo; aspectos: Aspecto[] }) {
  if (!resumo.quantidade) {
    return (
      <p className="rounded-2xl border border-grid bg-white p-5 text-suave">
        Ainda ninguém avaliou. A sua pode ser a primeira.
      </p>
    );
  }
  return (
    <section aria-label="Resumo das avaliações" className="grid gap-5 rounded-2xl border border-grid bg-white p-5 sm:grid-cols-[auto_1fr] sm:items-center">
      <div className="text-center sm:pr-6">
        <p className="font-display text-5xl font-extrabold text-ink">{formatarNota(resumo.media ?? 0)}</p>
        <p className="text-sm text-suave">
          média geral · {resumo.quantidade} {resumo.quantidade === 1 ? "avaliação" : "avaliações"}
        </p>
      </div>
      <dl className="grid gap-2">
        {aspectos.map((a) => {
          const v = resumo.aspectos[a.chave];
          return (
            <div key={a.chave} className="grid grid-cols-[9.5rem_1fr_2.5rem] items-center gap-2 text-sm">
              <dt>{a.nome}</dt>
              <dd className="h-2 overflow-hidden rounded-full bg-grid" aria-hidden>
                <div className="h-full rounded-full bg-ink" style={{ width: `${((v ?? 0) / 10) * 100}%` }} />
              </dd>
              <dd className="text-right font-bold tabular-nums">{v === null ? "—" : formatarNota(v)}</dd>
            </div>
          );
        })}
        {aspectos.some((a) => a.invertido) && (
          <p className="text-xs text-suave">
            Em {aspectos.filter((a) => a.invertido).map((a) => a.nome.toLowerCase()).join(" e ")}, nota alta
            quer dizer mais pesado. Na média geral elas contam ao contrário.
          </p>
        )}
      </dl>
    </section>
  );
}
