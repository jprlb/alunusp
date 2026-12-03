export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { FormularioJupiter } from "@/components/FormularioJupiter";
import { GradeSemana, type AulaNaGrade } from "@/components/GradeSemana";
import type { HorarioSalvo } from "@/lib/faltas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { criarClienteServidor } from "@/lib/supabase/server";

const DIAS = ["seg", "ter", "qua", "qui", "sex", "sab"];

type Matricula = {
  codigo: string;
  horarios: HorarioSalvo[];
  disciplinas: { nome: string | null } | null;
};

export default async function Painel() {
  if (!supabaseConfigurado) redirect("/");
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const [{ data: perfil }, { data: matriculasBrutas }] = await Promise.all([
    supabase.from("perfis").select("username, curso").eq("id", user.id).maybeSingle(),
    supabase.from("matriculas").select("codigo, horarios, disciplinas(nome)").eq("aluno_id", user.id),
  ]);

  // Primeiro acesso: o aluno escolhe como quer aparecer no site.
  if (!perfil?.username) redirect("/bem-vindo");

  const matriculas = (matriculasBrutas ?? []) as unknown as Matricula[];
  const aulas: AulaNaGrade[] = matriculas.flatMap((m) =>
    m.horarios
      .filter((h) => DIAS.includes(h.dia))
      .map((h) => ({ dia: DIAS.indexOf(h.dia), inicio: h.inicio, fim: h.fim, codigo: m.codigo })),
  );

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <span className="font-display text-2xl font-extrabold text-ink">alunusp</span>
        <form action="/auth/sair" method="post">
          <button className="text-sm text-ink underline underline-offset-4">Sair</button>
        </form>
      </div>

      <h1 className="mt-10 font-display text-4xl font-bold text-ink">Olá, {perfil.username}!</h1>
      <p className="mt-2 text-suave">
        {perfil.curso ? `${perfil.curso} · ` : ""}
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
            <h2 className="font-display text-2xl font-bold text-ink">Sua grade</h2>
            <p className="mt-1 text-sm text-suave">Grade horária do período atual</p>
            <div className="mt-4">
              <GradeSemana aulas={aulas} rotulo="Grade horária do período atual" />
            </div>
          </section>

          <section className="mt-10">
            <h2 className="font-display text-2xl font-bold text-ink">Matérias</h2>
            <ul className="mt-4 divide-y divide-grid rounded-2xl border border-grid bg-white">
              {matriculas.map((m) => (
                <li key={m.codigo} className="p-4">
                  <span className="font-bold text-ink">{m.codigo}</span>
                  {m.disciplinas?.nome && <span className="text-texto"> · {m.disciplinas.nome}</span>}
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
