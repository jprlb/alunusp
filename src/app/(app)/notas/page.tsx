export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { ITENS_PADRAO, type ItemNota } from "@/lib/notas";
import { criarClienteServidor } from "@/lib/supabase/server";
import { CartaoNotas } from "./CartaoNotas";

export const metadata = { title: "Notas · alunusp" };

type Matricula = { codigo: string; disciplinas: { nome: string | null } | null };

export default async function Notas() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const [{ data: matriculas }, { data: itens }] = await Promise.all([
    supabase.from("matriculas").select("codigo, disciplinas(nome)").eq("aluno_id", user.id).order("codigo"),
    supabase
      .from("notas_itens")
      .select("codigo, nome, peso, nota, ordem")
      .eq("aluno_id", user.id)
      .eq("semestre", "atual")
      .order("ordem"),
  ]);

  const porMateria = new Map<string, ItemNota[]>();
  for (const i of itens ?? []) {
    const lista = porMateria.get(i.codigo) ?? [];
    lista.push({ nome: i.nome, peso: Number(i.peso), nota: i.nota === null ? null : Number(i.nota) });
    porMateria.set(i.codigo, lista);
  }
  const materias = [...new Map(((matriculas ?? []) as unknown as Matricula[]).map((m) => [m.codigo, m])).values()];

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-ink">Notas</h1>
      <p className="mt-2 max-w-2xl text-suave">
        Cada matéria começa com (P1 + P2) ÷ 2. Em &quot;Editar fórmula&quot; você muda os pesos e
        adiciona trabalhos e listas. Itens sem nota ficam de fora da média parcial.
      </p>

      {materias.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-grid bg-white p-5">
          Você ainda não tem matérias. Importe sua grade em Faltas e grade.
        </p>
      ) : (
        <div className="mt-6 grid gap-4">
          {materias.map((m) => (
            <CartaoNotas
              key={m.codigo}
              codigo={m.codigo}
              nome={m.disciplinas?.nome ?? m.codigo}
              itensIniciais={porMateria.get(m.codigo) ?? ITENS_PADRAO}
            />
          ))}
        </div>
      )}
    </main>
  );
}
