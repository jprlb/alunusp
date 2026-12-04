export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { Busca, Nota } from "@/components/avaliacoes/Busca";
import { garantirDisciplina, mediasPor } from "@/lib/avaliacoes";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata = { title: "Matérias · alunusp" };

type Linha = { codigo: string; nome: string | null };

export default async function Materias({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const q = ((await searchParams).q ?? "").trim().slice(0, 60);
  const admin = criarClienteAdmin();
  const medias = await mediasPor("materia");

  let resultados: Linha[] = [];
  if (q) {
    const codigo = q.toUpperCase();
    if (/^[A-Z0-9]{5,8}$/.test(codigo)) {
      const achada = await garantirDisciplina(codigo);
      if (achada) resultados.push(achada);
    }
    const termo = q.replace(/[%_\\,()]/g, " ");
    const { data } = await admin
      .from("disciplinas")
      .select("codigo, nome")
      .or(`codigo.ilike.%${termo}%,nome.ilike.%${termo}%`)
      .order("nome")
      .limit(40);
    resultados = [...new Map([...resultados, ...(data ?? [])].map((d) => [d.codigo, d])).values()];
  }

  const { data: minhas } = await supabase
    .from("matriculas")
    .select("codigo, disciplinas(nome)")
    .eq("aluno_id", user.id)
    .order("codigo");
  const suas: Linha[] = [
    ...new Map(
      ((minhas ?? []) as unknown as { codigo: string; disciplinas: { nome: string | null } | null }[]).map((m) => [
        m.codigo,
        { codigo: m.codigo, nome: m.disciplinas?.nome ?? null },
      ]),
    ).values(),
  ];

  const codigosAvaliados = [...medias.entries()].sort((a, b) => b[1].quantidade - a[1].quantidade).slice(0, 20).map(([c]) => c);
  const { data: avaliadas } = codigosAvaliados.length
    ? await admin.from("disciplinas").select("codigo, nome").in("codigo", codigosAvaliados)
    : { data: [] };
  const maisAvaliadas = codigosAvaliados
    .map((c) => (avaliadas ?? []).find((d) => d.codigo === c))
    .filter(Boolean) as Linha[];

  const lista = (titulo: string, itens: Linha[], vazio?: string) => (
    <section className="mt-8">
      <h2 className="font-display text-xl font-bold text-ink">{titulo}</h2>
      {itens.length === 0 ? (
        vazio && <p className="mt-2 text-suave">{vazio}</p>
      ) : (
        <ul className="mt-3 divide-y divide-grid rounded-2xl border border-grid bg-white">
          {itens.map((m) => (
            <li key={m.codigo}>
              <Link href={`/materias/${m.codigo}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-ink/5">
                <span className="min-w-0">
                  <span className="font-mono text-sm text-suave">{m.codigo}</span>{" "}
                  <span className="font-bold">{m.nome ?? m.codigo}</span>
                </span>
                <Nota {...medias.get(m.codigo)} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-ink">Matérias</h1>
      <p className="mt-2 mb-5 text-suave">Avaliações anônimas de alunos da USP. Qualquer aluno pode avaliar.</p>
      <Busca acao="/materias" valor={q} placeholder="Código ou nome da matéria" />
      {q && lista(`Resultados para "${q}"`, resultados, "Nada encontrado. Tente o código da matéria, por exemplo EAE0111.")}
      {lista("Suas matérias", suas)}
      {lista("Mais avaliadas", maisAvaliadas)}
    </main>
  );
}
