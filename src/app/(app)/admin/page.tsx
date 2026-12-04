export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ehAdmin } from "@/lib/avaliacoes";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";
import { BotaoModerar } from "./BotaoModerar";

export const metadata = { title: "Moderação · alunusp" };

type Linha = {
  id: number;
  tipo: "materia" | "professor";
  codigo: string | null;
  professor_id: number | null;
  media: number;
  comentario: string | null;
  escondida: boolean;
  denuncias: { id: number }[];
  professores: { nome: string } | null;
};

export default async function Moderacao() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");
  if (!(await ehAdmin(user.id))) notFound();

  const { data } = await criarClienteAdmin()
    .from("avaliacoes")
    .select("id, tipo, codigo, professor_id, media, comentario, escondida, denuncias(id), professores(nome)")
    .order("atualizado_em", { ascending: false })
    .limit(300);
  const linhas = ((data ?? []) as unknown as Linha[]).filter((a) => a.escondida || a.denuncias.length > 0);
  linhas.sort((a, b) => b.denuncias.length - a.denuncias.length);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-ink">Moderação</h1>
      <p className="mt-2 text-suave">Avaliações denunciadas ou escondidas. Só contas admin veem esta página.</p>
      {linhas.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-grid bg-white p-5">Nenhuma denúncia. Tudo certo.</p>
      ) : (
        <ul className="mt-6 grid gap-3">
          {linhas.map((a) => {
            const alvo = a.tipo === "materia" ? `/materias/${a.codigo}` : `/professores/${a.professor_id}`;
            return (
              <li key={a.id} className="rounded-2xl border border-grid bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm">
                    <Link href={alvo} className="font-bold text-ink underline underline-offset-4">
                      {a.tipo === "materia" ? a.codigo : a.professores?.nome}
                    </Link>{" "}
                    · média {Number(a.media).toLocaleString("pt-BR")} ·{" "}
                    <span className={a.denuncias.length ? "font-bold text-alerta" : "text-suave"}>
                      {a.denuncias.length} {a.denuncias.length === 1 ? "denúncia" : "denúncias"}
                    </span>
                    {a.escondida && <span className="text-suave"> · escondida</span>}
                  </p>
                  <BotaoModerar id={a.id} escondida={a.escondida} />
                </div>
                <p className="mt-2 whitespace-pre-line">{a.comentario ?? <em className="text-suave">Sem comentário</em>}</p>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
