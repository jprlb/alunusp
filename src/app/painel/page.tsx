export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { FormularioJupiter } from "@/components/FormularioJupiter";
import { GradeSemana, type AulaNaGrade } from "@/components/GradeSemana";
import Link from "next/link";
import type { HorarioSalvo } from "@/lib/faltas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { criarClienteServidor } from "@/lib/supabase/server";

const DIAS = ["seg", "ter", "qua", "qui", "sex", "sab"];

type Matricula = {
  codigo: string;
  semestre: string;
  horarios: HorarioSalvo[];
  disciplinas: { nome: string | null; creditos_aula: number | null } | null;
};

// Período letivo de hoje: 1º semestre de fevereiro a julho, 2º de agosto a janeiro.
function periodoAtual(hoje = new Date()) {
  const mes = hoje.getMonth() + 1;
  const ano = hoje.getFullYear();
  if (mes === 1) return `${ano - 1}.2`;
  return mes >= 8 ? `${ano}.2` : `${ano}.1`;
}

function nomeDoPeriodo(s: string) {
  const m = s.match(/^(\d{4})\.(\d)$/);
  return m ? `${m[2]}º semestre de ${m[1]}` : s;
}

export default async function Painel({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const { periodo: periodoPedido } = await searchParams;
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
  const periodos = [...new Set(todas.map((m) => m.semestre))].sort();
  const atual = periodoAtual();
  const semestre =
    (periodoPedido && periodos.includes(periodoPedido) && periodoPedido) ||
    (periodos.includes(atual) ? atual : periodos.filter((p) => p <= atual).at(-1) ?? periodos[0]);
  const matriculas = todas.filter((m) => m.semestre === semestre);

  const aulas: AulaNaGrade[] = matriculas.flatMap((m) =>
    m.horarios
      .filter((h) => DIAS.includes(h.dia))
      .map((h) => ({ dia: DIAS.indexOf(h.dia), inicio: h.inicio, fim: h.fim, codigo: m.codigo })),
  );

  // O nome do Google vem com acentos ("João Pedro ..."); o do Jupiter vem em maiúsculas sem acento.
  // Mostramos os dois primeiros nomes, a não ser que o segundo seja "da", "de" etc.
  const meta = user.user_metadata ?? {};
  const nomeGoogle = [meta.full_name, meta.name].find((n) => typeof n === "string" && n.trim()) as
    | string
    | undefined;
  const capitalizar = (n: string) => n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
  const nomeCompleto = nomeGoogle ?? perfil?.nome?.split(" ").map(capitalizar).join(" ");
  const partes = nomeCompleto?.trim().split(/\s+/) ?? [];
  const particulas = ["da", "de", "do", "das", "dos", "e"];
  const primeiroNome =
    partes.length > 1 && !particulas.includes(partes[1].toLowerCase())
      ? `${partes[0]} ${partes[1]}`
      : partes[0];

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
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-ink">Sua grade</h2>
              {periodos.length > 1 && (
                <nav aria-label="Escolher período" className="flex rounded-lg border border-grid bg-white p-1 text-sm">
                  {periodos.map((p) => (
                    <Link
                      key={p}
                      href={`/painel?periodo=${p}`}
                      aria-current={p === semestre ? "page" : undefined}
                      className={`rounded-md px-3 py-1.5 ${
                        p === semestre ? "bg-ink font-bold text-white" : "text-ink hover:bg-ink/5"
                      }`}
                    >
                      {p}
                      {p === atual ? " (atual)" : ""}
                    </Link>
                  ))}
                </nav>
              )}
            </div>
            <p className="mt-1 text-sm text-suave">{nomeDoPeriodo(semestre!)}</p>
            <div className="mt-4">
              <GradeSemana aulas={aulas} rotulo={`Sua grade horária, ${nomeDoPeriodo(semestre!)}`} />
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
