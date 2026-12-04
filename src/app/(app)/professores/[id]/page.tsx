export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FormularioAvaliacao } from "@/components/avaliacoes/FormularioAvaliacao";
import { ListaAvaliacoes } from "@/components/avaliacoes/ListaAvaliacoes";
import { ResumoAvaliacoes } from "@/components/avaliacoes/ResumoAvaliacoes";
import { ASPECTOS, avaliacoesDe } from "@/lib/avaliacoes";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

export default async function Professor({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const admin = criarClienteAdmin();
  const { data: professor } = await admin.from("professores").select("id, nome").eq("id", id).maybeSingle();
  if (!professor) notFound();

  const [{ resumo, avaliacoes, minha }, { data: minhas }] = await Promise.all([
    avaliacoesDe({ tipo: "professor", professorId: id }, user.id),
    supabase.from("matriculas").select("codigo, disciplinas(nome)").eq("aluno_id", user.id),
  ]);
  const materias = ((minhas ?? []) as unknown as { codigo: string; disciplinas: { nome: string | null } | null }[]).map(
    (m) => ({ codigo: m.codigo, nome: m.disciplinas?.nome ?? m.codigo }),
  );

  // Matérias que aparecem nas avaliações deste professor.
  const codigos = [...new Set(avaliacoes.map((a) => a.codigo).filter(Boolean))] as string[];
  const { data: deuAula } = codigos.length
    ? await admin.from("disciplinas").select("codigo, nome").in("codigo", codigos)
    : { data: [] };
  const aspectos = ASPECTOS.professor;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link href="/professores" className="text-sm text-suave underline underline-offset-4">← Professores</Link>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink">{professor.nome}</h1>
      {!!deuAula?.length && (
        <p className="mt-2 text-sm text-suave">
          Avaliado em:{" "}
          {deuAula.map((d, i) => (
            <span key={d.codigo}>
              {i > 0 && ", "}
              <Link href={`/materias/${d.codigo}`} className="underline underline-offset-4">{d.nome ?? d.codigo}</Link>
            </span>
          ))}
        </p>
      )}

      <div className="mt-6">
        <ResumoAvaliacoes resumo={resumo} aspectos={aspectos} />
      </div>

      <details open={!minha} className="mt-6 rounded-2xl border border-grid bg-white p-5">
        <summary className="cursor-pointer font-display text-xl font-bold text-ink">
          {minha ? "Editar minha avaliação" : "Avaliar este professor"}
        </summary>
        <div className="mt-4">
          <FormularioAvaliacao tipo="professor" alvo={String(id)} aspectos={aspectos} atual={minha} materias={materias} />
        </div>
      </details>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-xl font-bold text-ink">Comentários</h2>
        <ListaAvaliacoes avaliacoes={avaliacoes} aspectos={aspectos} />
        {!avaliacoes.length && <p className="text-suave">Nenhum comentário ainda.</p>}
      </section>
    </main>
  );
}
