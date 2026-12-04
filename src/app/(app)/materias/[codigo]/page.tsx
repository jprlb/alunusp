export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FormularioAvaliacao } from "@/components/avaliacoes/FormularioAvaliacao";
import { ListaAvaliacoes } from "@/components/avaliacoes/ListaAvaliacoes";
import { ResumoAvaliacoes } from "@/components/avaliacoes/ResumoAvaliacoes";
import { ASPECTOS, avaliacoesDe, garantirDisciplina } from "@/lib/avaliacoes";
import { criarClienteServidor } from "@/lib/supabase/server";

export default async function Materia({ params }: { params: Promise<{ codigo: string }> }) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const codigo = decodeURIComponent((await params).codigo).toUpperCase();
  if (!/^[A-Z0-9]{5,8}$/.test(codigo)) notFound();
  const disciplina = await garantirDisciplina(codigo);
  if (!disciplina) notFound();

  const { resumo, avaliacoes, minha } = await avaliacoesDe({ tipo: "materia", codigo }, user.id);
  const aspectos = ASPECTOS.materia;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link href="/materias" className="text-sm text-suave underline underline-offset-4">← Matérias</Link>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink">
        <span className="block font-mono text-base font-normal text-suave">{codigo}</span>
        {disciplina.nome}
      </h1>

      <div className="mt-6">
        <ResumoAvaliacoes resumo={resumo} aspectos={aspectos} />
      </div>

      <details open={!minha} className="mt-6 rounded-2xl border border-grid bg-white p-5">
        <summary className="cursor-pointer font-display text-xl font-bold text-ink">
          {minha ? "Editar minha avaliação" : "Avaliar esta matéria"}
        </summary>
        <div className="mt-4">
          <FormularioAvaliacao tipo="materia" alvo={codigo} aspectos={aspectos} atual={minha} />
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
