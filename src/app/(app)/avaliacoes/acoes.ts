"use server";

import { revalidatePath } from "next/cache";
import { ASPECTOS, ehAdmin, mediaGeral, type TipoAvaliacao } from "@/lib/avaliacoes";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

export type EstadoAvaliacao = { erro: string | null; ok?: boolean };

async function alunoLogado() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}

const caminhoDe = (tipo: TipoAvaliacao, alvo: string) =>
  tipo === "materia" ? `/materias/${alvo}` : `/professores/${alvo}`;

export async function salvarAvaliacao(_: EstadoAvaliacao, dados: FormData): Promise<EstadoAvaliacao> {
  const alunoId = await alunoLogado();
  if (!alunoId) return { erro: "Entre de novo para avaliar." };

  const tipo = String(dados.get("tipo")) as TipoAvaliacao;
  if (tipo !== "materia" && tipo !== "professor") return { erro: "Avaliação inválida." };
  const alvo = String(dados.get("alvo") ?? "");

  const notas: Record<string, number> = {};
  for (const a of ASPECTOS[tipo]) {
    const n = Number(dados.get(a.chave));
    if (dados.get(a.chave) === null || !Number.isInteger(n) || n < 0 || n > 10)
      return { erro: `Dê uma nota de 0 a 10 para ${a.nome}.` };
    notas[a.chave] = n;
  }
  const comentario = String(dados.get("comentario") ?? "").trim().slice(0, 2000) || null;
  let codigo = String(dados.get("codigo") ?? "").trim().toUpperCase() || null;

  const admin = criarClienteAdmin();
  let professorId: number | null = null;
  if (tipo === "materia") {
    codigo = alvo.toUpperCase();
    if (!/^[A-Z0-9]{5,8}$/.test(codigo)) return { erro: "Matéria inválida." };
  } else {
    professorId = Number(alvo);
    if (!Number.isInteger(professorId)) return { erro: "Professor inválido." };
    if (codigo && !/^[A-Z0-9]{5,8}$/.test(codigo)) return { erro: "Use o código da matéria, por exemplo EAE0111." };
    if (codigo) {
      const { data } = await admin.from("disciplinas").select("codigo").eq("codigo", codigo).maybeSingle();
      if (!data) return { erro: `Não achamos a matéria ${codigo}. Confira o código.` };
    }
  }

  const registro = {
    autor_id: alunoId,
    tipo,
    codigo,
    professor_id: professorId,
    notas,
    media: Math.round(mediaGeral(tipo, notas) * 100) / 100,
    comentario,
    atualizado_em: new Date().toISOString(),
  };

  let busca = admin.from("avaliacoes").select("id").eq("autor_id", alunoId).eq("tipo", tipo);
  busca = tipo === "materia" ? busca.eq("codigo", codigo) : busca.eq("professor_id", professorId);
  const { data: existente } = await busca.maybeSingle();

  const { error } = existente
    ? await admin.from("avaliacoes").update(registro).eq("id", existente.id)
    : await admin.from("avaliacoes").insert(registro);
  if (error) return { erro: `Não foi possível salvar. (${error.message})` };

  revalidatePath(caminhoDe(tipo, alvo));
  revalidatePath(tipo === "materia" ? "/materias" : "/professores");
  return { erro: null, ok: true };
}

export async function apagarAvaliacao(id: number) {
  const alunoId = await alunoLogado();
  if (!alunoId) return;
  await criarClienteAdmin().from("avaliacoes").delete().eq("id", id).eq("autor_id", alunoId);
  revalidatePath("/materias", "layout");
  revalidatePath("/professores", "layout");
}

export async function denunciarAvaliacao(id: number): Promise<{ ok: boolean }> {
  const alunoId = await alunoLogado();
  if (!alunoId) return { ok: false };
  const { error } = await criarClienteAdmin()
    .from("denuncias")
    .upsert({ avaliacao_id: id, autor_id: alunoId }, { onConflict: "avaliacao_id,autor_id", ignoreDuplicates: true });
  return { ok: !error };
}

export async function esconderAvaliacao(id: number, escondida: boolean) {
  const alunoId = await alunoLogado();
  if (!alunoId || !(await ehAdmin(alunoId))) return;
  const admin = criarClienteAdmin();
  await admin.from("avaliacoes").update({ escondida }).eq("id", id);
  if (!escondida) await admin.from("denuncias").delete().eq("avaliacao_id", id);
  revalidatePath("/admin");
  revalidatePath("/materias", "layout");
  revalidatePath("/professores", "layout");
}

export type EstadoProfessor = { erro: string | null; id?: number };

export async function adicionarProfessor(_: EstadoProfessor, dados: FormData): Promise<EstadoProfessor> {
  const alunoId = await alunoLogado();
  if (!alunoId) return { erro: "Entre de novo para adicionar." };
  const nome = String(dados.get("nome") ?? "").replace(/\s+/g, " ").trim();
  if (nome.length < 5 || !nome.includes(" ")) return { erro: "Escreva nome e sobrenome do professor." };
  if (nome.length > 80) return { erro: "Nome comprido demais." };

  const admin = criarClienteAdmin();
  const { data: igual } = await admin.from("professores").select("id").ilike("nome", nome.replace(/[%_\\]/g, "\\$&")).maybeSingle();
  if (igual) return { erro: null, id: igual.id };

  const { data, error } = await admin
    .from("professores")
    .insert({ nome, criado_por: alunoId })
    .select("id")
    .single();
  if (error) return { erro: `Não foi possível adicionar. (${error.message})` };
  revalidatePath("/professores");
  return { erro: null, id: data.id };
}
