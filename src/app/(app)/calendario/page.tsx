import Link from "next/link";
import { redirect } from "next/navigation";
import { EtiquetaTipo, corDoPonto, type TipoEvento } from "@/components/EtiquetaTipo";
import { atualizarSeVelho, diaEmSP, formatarHora } from "@/lib/calendario";
import { criarClienteServidor } from "@/lib/supabase/server";
import { BotaoApagar } from "./BotaoApagar";
import { FormularioEvento } from "./FormularioEvento";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

type Evento = {
  id: number;
  origem: "edisciplinas" | "aluno";
  tipo: TipoEvento;
  titulo: string;
  codigo: string | null;
  disciplina: string | null;
  inicio: string;
  dia_inteiro: boolean;
};

const doisDig = (n: number) => String(n).padStart(2, "0");

export default async function Calendario({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  await atualizarSeVelho(user.id);

  const hoje = diaEmSP(new Date());
  const { mes } = await searchParams;
  const [ano, m] = (/^\d{4}-\d{2}$/.test(mes ?? "") ? mes! : hoje.slice(0, 7)).split("-").map(Number);
  const inicioMes = `${ano}-${doisDig(m)}-01`;
  const proximo = m === 12 ? `${ano + 1}-01` : `${ano}-${doisDig(m + 1)}`;
  const anterior = m === 1 ? `${ano - 1}-12` : `${ano}-${doisDig(m - 1)}`;

  const [{ data: eventosBrutos }, { data: matriculas }, perfilRes] = await Promise.all([
    supabase
      .from("eventos")
      .select("id, origem, tipo, titulo, codigo, disciplina, inicio, dia_inteiro")
      .eq("aluno_id", user.id)
      .gte("inicio", new Date(`${inicioMes}T00:00:00-03:00`).toISOString())
      .lt("inicio", new Date(`${proximo}-01T00:00:00-03:00`).toISOString())
      .order("inicio"),
    supabase.from("matriculas").select("codigo, disciplinas(nome)").eq("aluno_id", user.id),
    supabase.from("perfis").select("edisciplinas_link").eq("id", user.id).maybeSingle(),
  ]);

  const nomes = new Map(
    ((matriculas ?? []) as unknown as { codigo: string; disciplinas: { nome: string | null } | null }[]).map((x) => [
      x.codigo,
      x.disciplinas?.nome ?? x.codigo,
    ]),
  );
  const eventos = (eventosBrutos ?? []) as Evento[];
  const porDia = new Map<string, Evento[]>();
  for (const e of eventos) {
    const d = diaEmSP(e.inicio);
    porDia.set(d, [...(porDia.get(d) ?? []), e]);
  }
  const nomeMateria = (e: Evento) =>
    e.codigo ? `${e.codigo} · ${nomes.get(e.codigo) ?? e.disciplina ?? ""}`.replace(/ · $/, "") : e.disciplina;

  // Grade do mês começando no domingo.
  const primeiroDiaSemana = new Date(Date.UTC(ano, m - 1, 1)).getUTCDay();
  const diasNoMes = new Date(Date.UTC(ano, m, 0)).getUTCDate();
  const celulas = [
    ...Array.from({ length: primeiroDiaSemana }, () => null),
    ...Array.from({ length: diasNoMes }, (_, i) => `${ano}-${doisDig(m)}-${doisDig(i + 1)}`),
  ];

  const temEdisciplinas = Boolean(perfilRes.data?.edisciplinas_link);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-4xl font-bold text-ink">Calendário</h1>
      <p className="mt-2 text-suave">
        {temEdisciplinas
          ? "Os prazos do e-Disciplinas entram sozinhos e são atualizados a cada poucas horas."
          : "Para trazer os prazos do e-Disciplinas, atualize sua grade com o Nº USP na aba Faltas e grade."}
      </p>

      <section className="mt-6 rounded-2xl border border-grid bg-white p-3 sm:p-5">
        <div className="flex items-center justify-between">
          <Link href={`/calendario?mes=${anterior}`} className="rounded-lg px-3 py-1.5 text-ink hover:bg-ink/5" aria-label="Mês anterior">
            ‹
          </Link>
          <h2 className="font-display text-xl font-bold capitalize text-ink">
            {MESES[m - 1]} de {ano}
          </h2>
          <Link href={`/calendario?mes=${proximo}`} className="rounded-lg px-3 py-1.5 text-ink hover:bg-ink/5" aria-label="Próximo mês">
            ›
          </Link>
        </div>

        <div className="mt-3 grid grid-cols-7 text-center text-xs font-bold text-suave">
          {DIAS.map((d) => (
            <div key={d} className="py-1">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-grid bg-grid">
          {celulas.map((dia, i) => {
            const evs = dia ? porDia.get(dia) ?? [] : [];
            return (
              <div key={i} className={`min-h-14 bg-white p-1 sm:min-h-20 ${dia === hoje ? "ring-2 ring-inset ring-ink" : ""}`}>
                {dia && (
                  <>
                    <span className={`text-xs ${dia === hoje ? "font-bold text-ink" : "text-suave"}`}>{Number(dia.slice(8))}</span>
                    <div className="mt-0.5 flex flex-wrap gap-0.5 sm:hidden">
                      {evs.map((e) => (
                        <span key={e.id} className={`h-1.5 w-1.5 rounded-full ${corDoPonto[e.tipo]}`} />
                      ))}
                    </div>
                    <ul className="mt-0.5 hidden space-y-0.5 sm:block">
                      {evs.slice(0, 3).map((e) => (
                        <li key={e.id} className="flex items-center gap-1 truncate text-[11px] leading-tight text-texto" title={e.titulo}>
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${corDoPonto[e.tipo]}`} />
                          <span className="truncate">{e.codigo ?? e.titulo}</span>
                        </li>
                      ))}
                      {evs.length > 3 && <li className="text-[11px] text-suave">+{evs.length - 3}</li>}
                    </ul>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold text-ink">Neste mês</h2>
        {eventos.length === 0 ? (
          <p className="mt-2 text-suave">Nenhuma prova ou entrega em {MESES[m - 1]}.</p>
        ) : (
          <ul className="mt-4 divide-y divide-grid rounded-2xl border border-grid bg-white">
            {eventos.map((e) => (
              <li key={e.id} className="flex gap-4 p-4">
                <div className="w-14 shrink-0 text-center">
                  <p className="font-display text-2xl font-bold leading-none text-ink">{Number(diaEmSP(e.inicio).slice(8))}</p>
                  <p className="text-xs text-suave">{e.dia_inteiro ? "dia todo" : formatarHora(e.inicio)}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <EtiquetaTipo tipo={e.tipo} />
                    <span className="font-bold text-texto">{e.titulo}</span>
                  </p>
                  {nomeMateria(e) && <p className="mt-0.5 truncate text-sm text-suave">{nomeMateria(e)}</p>}
                  <p className="mt-0.5 text-xs text-suave">
                    {e.origem === "edisciplinas" ? "Do e-Disciplinas" : "Adicionado por você"}
                  </p>
                </div>
                {e.origem === "aluno" && <BotaoApagar id={e.id} titulo={e.titulo} />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <details className="mt-8 rounded-2xl border border-grid bg-white p-5">
        <summary className="cursor-pointer font-bold text-ink">Adicionar prova ou entrega</summary>
        <div className="mt-4">
          <FormularioEvento materias={[...nomes].map(([codigo, nome]) => ({ codigo, nome }))} />
        </div>
      </details>
    </main>
  );
}
