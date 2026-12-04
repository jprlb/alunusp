import "server-only";
import { baixarCalendario } from "./edisciplinas";
import { criarClienteAdmin } from "./supabase/admin";

// Depois de quanto tempo os prazos do e-Disciplinas são buscados de novo.
const VALIDADE_MS = 3 * 60 * 60 * 1000;

type Admin = ReturnType<typeof criarClienteAdmin>;

// Baixa o calendário do e-Disciplinas e troca os prazos guardados pelos novos.
export async function sincronizarEdisciplinas(admin: Admin, alunoId: string, link: string) {
  const eventos = await baixarCalendario(link);

  if (eventos.length) {
    const { error } = await admin.from("eventos").upsert(
      eventos.map((e) => ({
        aluno_id: alunoId,
        origem: "edisciplinas",
        uid: e.uid,
        tipo: e.tipo,
        titulo: e.titulo,
        codigo: e.codigo,
        disciplina: e.disciplina,
        inicio: e.inicio,
        dia_inteiro: e.diaInteiro,
      })),
      { onConflict: "aluno_id,origem,uid" },
    );
    if (error) throw new Error(`eventos: ${error.message}`);
  }

  // Prazos futuros que sumiram do e-Disciplinas (atividade apagada ou movida).
  const agora = new Date().toISOString();
  let apagar = admin
    .from("eventos")
    .delete()
    .eq("aluno_id", alunoId)
    .eq("origem", "edisciplinas")
    .gte("inicio", agora);
  if (eventos.length) apagar = apagar.not("uid", "in", `(${eventos.map((e) => `"${e.uid.replace(/"/g, "")}"`).join(",")})`);
  await apagar;

  await admin
    .from("perfis")
    .update({ edisciplinas_atualizado_em: new Date().toISOString() })
    .eq("id", alunoId);

  return eventos.length;
}

// Atualiza os prazos se a última busca tiver mais de 3 horas. Nunca quebra a página.
export async function atualizarSeVelho(alunoId: string) {
  try {
    const admin = criarClienteAdmin();
    const { data: perfil } = await admin
      .from("perfis")
      .select("edisciplinas_link, edisciplinas_atualizado_em")
      .eq("id", alunoId)
      .maybeSingle();
    if (!perfil?.edisciplinas_link) return;
    const ultima = perfil.edisciplinas_atualizado_em ? Date.parse(perfil.edisciplinas_atualizado_em) : 0;
    if (Date.now() - ultima < VALIDADE_MS) return;
    await sincronizarEdisciplinas(admin, alunoId, perfil.edisciplinas_link);
  } catch (e) {
    console.error("[calendario] não foi possível atualizar o e-Disciplinas:", (e as Error)?.message);
  }
}

// Formata datas no horário de São Paulo.
const fuso = "America/Sao_Paulo";
export const formatarDia = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, weekday: "short", day: "2-digit", month: "short" }).format(new Date(iso));
export const formatarHora = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
export const diaEmSP = (iso: string | Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: fuso }).format(new Date(iso)); // AAAA-MM-DD
