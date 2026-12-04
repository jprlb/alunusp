"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { ItemNota } from "@/lib/notas";

// Troca todos os itens de nota de uma matéria pela lista nova.
export async function salvarNotas(codigo: string, itens: ItemNota[]): Promise<{ erro: string | null }> {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "Entre de novo para salvar." };
  if (!/^[A-Z0-9]{5,8}$/i.test(codigo)) return { erro: "Matéria inválida." };
  if (!Array.isArray(itens) || itens.length > 30) return { erro: "Itens demais." };

  const linhas = [];
  for (const [ordem, i] of itens.entries()) {
    const nome = String(i.nome ?? "").trim().slice(0, 40);
    const peso = Number(i.peso);
    const nota = i.nota === null || i.nota === undefined ? null : Number(i.nota);
    if (!nome) return { erro: "Todo item precisa de um nome." };
    if (!(peso > 0 && peso <= 100)) return { erro: `O peso de ${nome} precisa ser maior que zero.` };
    if (nota !== null && !(nota >= 0 && nota <= 10)) return { erro: `A nota de ${nome} vai de 0 a 10.` };
    linhas.push({ aluno_id: user.id, codigo, semestre: "atual", ordem, nome, peso, nota });
  }

  const { error: erroApagar } = await supabase
    .from("notas_itens")
    .delete()
    .eq("aluno_id", user.id)
    .eq("codigo", codigo)
    .eq("semestre", "atual");
  if (erroApagar) return { erro: `Não foi possível salvar. (${erroApagar.message})` };

  if (linhas.length) {
    const { error } = await supabase.from("notas_itens").insert(linhas);
    if (error) return { erro: `Não foi possível salvar. (${error.message})` };
  }
  revalidatePath("/notas");
  return { erro: null };
}
