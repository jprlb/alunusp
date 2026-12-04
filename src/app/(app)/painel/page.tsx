export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { PainelAvisos, DIAS_AVISO, type Aviso } from "@/components/PainelAvisos";
import { atualizarSeVelho } from "@/lib/calendario";
import { FormularioJupiter } from "@/components/FormularioJupiter";
import { GradeSemana, type AulaNaGrade } from "@/components/GradeSemana";
import { limiteDeFaltas, situacao, type HorarioSalvo } from "@/lib/faltas";
import { ContadorFaltas } from "./ContadorFaltas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { criarClienteServidor } from "@/lib/supabase/server";

const DIAS = ["seg", "ter", "qua", "qui", "sex", "sab"];

type Matricula = {
  codigo: string;
  horarios: HorarioSalvo[];
  disciplinas: { nome: string | null; creditos_aula: number | null } | null;
};

export default async function Painel() {
  if (!supabaseConfigurado) redirect("/");
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  await atualizarSeVelho(user.id);
  const agora = new Date();
  const limiteAvisos = new Date(agora.getTime() + DIAS_AVISO * 86400000);

  const [{ data: perfil }, { data: matriculasBrutas }, { data: faltasBrutas }, { data: proximos }] = await Promise.all([
    supabase.from("perfis").select("username, curso").eq("id", user.id).maybeSingle(),
    supabase
      .from("matriculas")
      .select("codigo, horarios, disciplinas(nome, creditos_aula)")
      .eq("aluno_id", user.id),
    supabase.from("faltas").select("codigo, aulas").eq("aluno_id", user.id).eq("semestre", "atual"),
    supabase
      .from("eventos")
      .select("id, tipo, titulo, codigo, inicio, dia_inteiro")
      .eq("aluno_id", user.id)
      .gte("inicio", new Date(agora.getTime() - 3 * 3600000).toISOString())
      .lte("inicio", limiteAvisos.toISOString())
      .order("inicio"),
  ]);

  // Primeiro acesso: o aluno escolhe como quer aparecer no site.
  if (!perfil?.username) redirect("/bem-vindo");

  const faltasPorMateria = new Map<string, number>();
  for (const f of faltasBrutas ?? []) {
    faltasPorMateria.set(f.codigo, (faltasPorMateria.get(f.codigo) ?? 0) + (f.aulas ?? 1));
  }

  const matriculas = ((matriculasBrutas ?? []) as unknown as Matricula[]).map((m) => {
    const faltas = faltasPorMateria.get(m.codigo) ?? 0;
    const limite = limiteDeFaltas(m.disciplinas?.creditos_aula ?? null, m.horarios);
    return {
      ...m,
      nome: m.disciplinas?.nome ?? m.codigo,
      faltas,
      limite,
      tom: situacao(faltas, limite),
    };
  });

  const aulas: AulaNaGrade[] = matriculas.flatMap((m) =>
    m.horarios
      .filter((h) => DIAS.includes(h.dia))
      .map((h) => ({
        dia: DIAS.indexOf(h.dia),
        inicio: h.inicio,
        fim: h.fim,
        codigo: m.codigo,
        detalhe: m.limite !== null ? `${m.faltas}/${m.limite} faltas` : `${m.faltas} faltas`,
        tom: m.tom,
      })),
  );

  // Aviso só para matérias em que o aluno já usou 70% ou mais do limite.
  const avisos = matriculas
    .filter((m) => m.tom !== "ok" && m.limite !== null)
    .map((m) =>
      m.tom === "estourou"
        ? `Em ${m.nome} você passou do limite: são ${m.faltas} faltas para ${m.limite} permitidas.`
        : `Em ${m.nome} você já usou ${m.faltas} das ${m.limite} faltas permitidas. ${
            m.limite! - m.faltas === 0
              ? "Não dá para faltar mais nenhuma aula."
              : `Ainda dá para faltar ${m.limite! - m.faltas} ${m.limite! - m.faltas === 1 ? "aula" : "aulas"}.`
          }`,
    );

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="mt-4 font-display text-4xl font-bold text-ink">Olá, {perfil.username}!</h1>
      <p className="mt-2 text-suave">
        {perfil.curso ? `${perfil.curso} · ` : ""}
        {user.email}
      </p>

      <PainelAvisos avisos={(proximos ?? []) as Aviso[]} />

      {matriculas.length === 0 ? (
        <section className="mt-8 max-w-md rounded-2xl border border-grid bg-white p-6">
          <h2 className="font-display text-xl font-bold text-ink">Traga sua grade do Jupiter</h2>
          <p className="mt-2 mb-5 text-suave">
            Entre com seu Nº USP e Senha Única uma vez. Suas matérias e horários aparecem aqui.
          </p>
          <FormularioJupiter textoBotao="Importar minha grade" />
        </section>
      ) : (
        <>
          <section className="mt-8">
            <h2 className="font-display text-2xl font-bold text-ink">Sua grade</h2>
            <p className="mt-1 text-sm text-suave">Grade horária do período atual</p>
            <div className="mt-4">
              <GradeSemana
                aulas={aulas}
                rotulo="Grade horária do período atual"
                legenda={avisos.length ? avisos.join(" ") : undefined}
              />
            </div>
          </section>

          <section className="mt-10">
            <h2 className="font-display text-2xl font-bold text-ink">Matérias e faltas</h2>
            <p className="mt-1 text-sm text-suave">
              Toque em “+ Faltei” sempre que faltar a uma aula. O limite é 30% das aulas, calculado pelos créditos.
            </p>
            <ul className="mt-4 divide-y divide-grid rounded-2xl border border-grid bg-white">
              {matriculas.map((m) => (
                <li
                  key={m.codigo}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <p>
                    <span className="font-bold text-ink">{m.codigo}</span>
                    {m.disciplinas?.nome && <span className="text-texto"> · {m.disciplinas.nome}</span>}
                  </p>
                  <ContadorFaltas codigo={m.codigo} nome={m.nome} faltas={m.faltas} limite={m.limite} />
                </li>
              ))}
            </ul>
          </section>

          <details className="mt-8 max-w-md">
            <summary className="cursor-pointer text-sm text-ink underline underline-offset-4">
              Atualizar grade com o Jupiter
            </summary>
            <div className="mt-4 rounded-2xl border border-grid bg-white p-5">
              <FormularioJupiter textoBotao="Atualizar minha grade" />
            </div>
          </details>
        </>
      )}
    </main>
  );
}
