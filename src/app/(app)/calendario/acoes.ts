"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";

export type EstadoEvento = { erro: string | null; ok?: boolean };

export async function adicionarEvento(_: EstadoEvento, dados: FormData): Promise<EstadoEvento> {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "Entre de novo para adicionar." };

  const titulo = String(dados.get("titulo") ?? "").trim();
  const codigo = String(dados.get("codigo") ?? "").trim() || null;
  const tipo = String(dados.get("tipo") ?? "prova");
  const data = String(dados.get("data") ?? "");
  const hora = String(dados.get("hora") ?? "");

  if (!titulo) return { erro: "Dê um nome, por exemplo P1." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return { erro: "Escolha a data." };
  if (!["prova", "entrega", "outro"].includes(tipo)) return { erro: "Tipo inválido." };

  const inicio = new Date(`${data}T${/^\d{2}:\d{2}$/.test(hora) ? hora : "12:00"}:00-03:00`).toISOString();
  const { error } = await supabase.from("eventos").insert({
    aluno_id: user.id,
    origem: "aluno",
    uid: crypto.randomUUID(),
    tipo,
    titulo: titulo.slice(0, 120),
    codigo,
    inicio,
    dia_inteiro: !hora,
  });
  if (error) return { erro: `Não foi possível salvar. (${error.message})` };

  revalidatePath("/calendario");
  revalidatePath("/painel");
  return { erro: null, ok: true };
}

export async function apagarEvento(id: number) {
  const supabase = await criarClienteServidor();
  await supabase.from("eventos").delete().eq("id", id).eq("origem", "aluno");
  revalidatePath("/calendario");
  revalidatePath("/painel");
}
