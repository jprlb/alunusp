export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { FormularioJupiter } from "@/components/FormularioJupiter";
import { GradeSemana, type AulaNaGrade } from "@/components/GradeSemana";
import { limiteDeFaltas, type HorarioSalvo } from "@/lib/faltas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { criarClienteServidor } from "@/lib/supabase/server";

const DIAS = ["seg", "ter", "qua", "qui", "sex", "sab"];

type Matricula = {
  codigo: string;
  semestre: string;
  horarios: HorarioSalvo[];
  disciplinas: { nome: string | null; creditos_aula: number | null } | null;
};

function nomeDoSemestre(s: string) {
  const m = s.match(/^(\d{4})(\d)$/);
  return m ? `${m[2]}º semestre de ${m[1]}` : s;
}

export default async function Painel() {
  if (!supabaseConfigurado) redirect("/");
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const [{ data: perfil }, { data: matriculasBrutas }] = await Promise.all([
    supabase.from("perfis").select("nome, curso, grade_atualizada_em").eq("id", user.id).maybeSingle(),
    supabase
      .from("matriculas")
      .select("codigo, semestre, horarios, disciplinas(nome, creditos_aula)")
      .eq("aluno_id", user.id),
  ]);

  const todas = (matriculasBrutas ?? []) as unknown as Matricula[];
  const semestre = todas.map((m) => m.semestre).sort().at(-1);
  const matriculas = todas.filter((m) => m.semestre === semestre);

  const aulas: AulaNaGrade[] = matriculas.flatMap((m) =>
    m.horarios
      .filter((h) => DIAS.includes(h.dia))
      .map((h) => ({ dia: DIAS.indexOf(h.dia), inicio: h.inicio, fim: h.fim, codigo: m.codigo })),
  );

  const primeiroNome = perfil?.nome?.split(" ")[0];

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <span className="font-display text-2xl font-extrabold text-ink">alunusp</span>
        <form action="/auth/sair" method="post">
          <button className="text-sm text-ink underline underline-offset-4">Sair</button>
        </form>
      </div>

      <h1 className="mt-10 font-display text-4xl font-bold text-ink">
        {primeiroNome ? `Olá, ${primeiroNome}!` : "Olá!"}
      </h1>
      <p className="mt-2 text-suave">
        {perfil?.curso ? `${perfil.curso} · ` : ""}
        {user.email}
      </p>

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
            <h2 className="font-display text-2xl font-bold text-ink">
              Sua grade, {nomeDoSemestre(semestre!)}
            </h2>
            <div className="mt-4">
              <GradeSemana aulas={aulas} rotulo="Sua grade horária" />
            </div>
          </section>

          <section className="mt-10">
            <h2 className="font-display text-2xl font-bold text-ink">Matérias</h2>
            <ul className="mt-4 divide-y divide-grid rounded-2xl border border-grid bg-white">
              {matriculas.map((m) => {
                const limite = limiteDeFaltas(m.disciplinas?.creditos_aula ?? null, m.horarios);
                return (
                  <li key={m.codigo} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-bold text-texto">
                        {m.codigo}
                        {m.disciplinas?.nome ? ` · ${m.disciplinas.nome}` : ""}
                      </p>
                      <p className="text-sm text-suave">
                        {m.horarios.map((h) => `${h.dia} ${h.inicio}–${h.fim}`).join(", ")}
                      </p>
                    </div>
                    <p className="text-sm text-ink sm:text-right">
                      {limite
                        ? `Pode faltar até ${limite.aulas ?? "?"} aulas (${limite.horas.toLocaleString("pt-BR")}h)`
                        : "Limite de faltas indisponível"}
                    </p>
                  </li>
                );
              })}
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
