export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { Busca, Nota } from "@/components/avaliacoes/Busca";
import { mediasPor } from "@/lib/avaliacoes";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";
import { FormularioProfessor } from "./FormularioProfessor";

export const metadata = { title: "Professores · alunusp" };

export default async function Professores({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const q = ((await searchParams).q ?? "").trim().slice(0, 60);
  const admin = criarClienteAdmin();
  const medias = await mediasPor("professor");

  let consulta = admin.from("professores").select("id, nome").order("nome").limit(q ? 50 : 200);
  if (q) {
    // Procura cada palavra separada, sem ligar para acentos digitados ou não.
    for (const palavra of q.replace(/[%_\\,()]/g, " ").split(/\s+/).filter(Boolean)) {
      consulta = consulta.ilike("nome", `%${palavra}%`);
    }
  }
  const { data: professores } = await consulta;
  const lista = (professores ?? []).sort(
    (a, b) => (medias.get(String(b.id))?.quantidade ?? 0) - (medias.get(String(a.id))?.quantidade ?? 0),
  );

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-ink">Professores</h1>
      <p className="mt-2 mb-5 text-suave">Avaliações anônimas de alunos da USP. Qualquer aluno pode avaliar.</p>
      <Busca acao="/professores" valor={q} placeholder="Nome do professor" />

      <section className="mt-8">
        <h2 className="font-display text-xl font-bold text-ink">{q ? `Resultados para "${q}"` : "Professores avaliados"}</h2>
        {lista.length === 0 ? (
          <p className="mt-2 text-suave">{q ? "Ninguém com esse nome ainda." : "Nenhum professor cadastrado ainda."}</p>
        ) : (
          <ul className="mt-3 divide-y divide-grid rounded-2xl border border-grid bg-white">
            {lista.map((p) => (
              <li key={p.id}>
                <Link href={`/professores/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-ink/5">
                  <span className="font-bold">{p.nome}</span>
                  <Nota {...medias.get(String(p.id))} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <details open={Boolean(q) && lista.length === 0} className="mt-8 rounded-2xl border border-grid bg-white p-5">
        <summary className="cursor-pointer font-bold text-ink">Não achou? Adicione o professor</summary>
        <p className="mt-2 mb-3 text-sm text-suave">Confira a grafia no Jupiter para não criar o mesmo professor duas vezes.</p>
        <FormularioProfessor sugestao={q} />
      </details>
    </main>
  );
}
