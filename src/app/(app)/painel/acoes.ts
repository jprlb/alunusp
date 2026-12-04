"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";

const SEMESTRE = "atual";

async function alunoLogado() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Entre de novo para marcar faltas.");
  return { supabase, alunoId: user.id };
}

export async function marcarFalta(codigo: string) {
  const { supabase, alunoId } = await alunoLogado();
  const { error } = await supabase
    .from("faltas")
    .insert({ aluno_id: alunoId, codigo, semestre: SEMESTRE, aulas: 1 });
  if (error) throw new Error("Não foi possível marcar a falta. Tente de novo.");
  revalidatePath("/painel");
}

export async function desfazerFalta(codigo: string) {
  const { supabase, alunoId } = await alunoLogado();
  const { data: ultima } = await supabase
    .from("faltas")
    .select("id")
    .eq("aluno_id", alunoId)
    .eq("codigo", codigo)
    .eq("semestre", SEMESTRE)
    .order("criado_em", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!ultima) return;
  const { error } = await supabase.from("faltas").delete().eq("id", ultima.id);
  if (error) throw new Error("Não foi possível desfazer a falta. Tente de novo.");
  revalidatePath("/painel");
}
