import "server-only";
import { buscarDisciplina } from "@/lib/jupiter";
import { criarClienteAdmin } from "@/lib/supabase/admin";

export type TipoAvaliacao = "materia" | "professor";
export type Aspecto = { chave: string; nome: string; dica: string; invertido?: boolean };

// Aspectos de 0 a 10. Nos "invertidos", nota alta é pior (mais difícil, mais
// trabalho), então na média geral eles contam como 10 − nota.
export const ASPECTOS: Record<TipoAvaliacao, Aspecto[]> = {
  materia: [
    { chave: "dificuldade", nome: "Dificuldade", dica: "0 = muito fácil, 10 = muito difícil", invertido: true },
    { chave: "carga", nome: "Carga de trabalho", dica: "0 = quase nada, 10 = muito pesada", invertido: true },
    { chave: "utilidade", nome: "Utilidade", dica: "O quanto vale a pena para o curso", },
    { chave: "material", nome: "Qualidade do material", dica: "Slides, listas, livros, e-Disciplinas" },
  ],
  professor: [
    { chave: "didatica", nome: "Didática", dica: "Explica bem, aula organizada" },
    { chave: "provas", nome: "Clareza das provas", dica: "Cobra o que ensinou, enunciados claros" },
    { chave: "correcao", nome: "Justiça na correção", dica: "Critérios claros e coerentes" },
    { chave: "disponibilidade", nome: "Disponibilidade", dica: "Responde dúvidas, atende alunos" },
  ],
};

export function mediaGeral(tipo: TipoAvaliacao, notas: Record<string, number>) {
  const valores = ASPECTOS[tipo].map((a) => (a.invertido ? 10 - notas[a.chave] : notas[a.chave]));
  return valores.reduce((s, v) => s + v, 0) / valores.length;
}

export type AvaliacaoPublica = {
  id: number;
  notas: Record<string, number>;
  media: number;
  comentario: string | null;
  codigo: string | null;
  data: string;
  minha: boolean;
  escondida: boolean;
};

export type Resumo = { quantidade: number; media: number | null; aspectos: Record<string, number | null> };

export function resumir(tipo: TipoAvaliacao, lista: { notas: Record<string, number>; media: number }[]): Resumo {
  const media = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
  return {
    quantidade: lista.length,
    media: media(lista.map((a) => Number(a.media))),
    aspectos: Object.fromEntries(
      ASPECTOS[tipo].map((a) => [a.chave, media(lista.map((x) => Number(x.notas[a.chave])).filter(Number.isFinite))]),
    ),
  };
}

// Lê as avaliações de uma matéria ou de um professor. O autor nunca sai daqui:
// só usamos para marcar qual é a do próprio aluno.
export async function avaliacoesDe(
  filtro: { tipo: "materia"; codigo: string } | { tipo: "professor"; professorId: number },
  alunoId: string,
) {
  const admin = criarClienteAdmin();
  let consulta = admin
    .from("avaliacoes")
    .select("id, autor_id, notas, media, comentario, codigo, atualizado_em, escondida")
    .eq("tipo", filtro.tipo)
    .order("atualizado_em", { ascending: false });
  consulta =
    filtro.tipo === "materia" ? consulta.eq("codigo", filtro.codigo) : consulta.eq("professor_id", filtro.professorId);
  const { data, error } = await consulta;
  if (error) throw error;

  const todas: AvaliacaoPublica[] = (data ?? []).map((a) => ({
    id: a.id,
    notas: a.notas,
    media: Number(a.media),
    comentario: a.comentario,
    codigo: a.codigo,
    data: a.atualizado_em,
    minha: a.autor_id === alunoId,
    escondida: a.escondida,
  }));
  const visiveis = todas.filter((a) => !a.escondida || a.minha);
  return {
    resumo: resumir(filtro.tipo, todas.filter((a) => !a.escondida)),
    avaliacoes: visiveis,
    minha: todas.find((a) => a.minha) ?? null,
  };
}

// Média e quantidade por matéria ou por professor, para as listas.
export async function mediasPor(tipo: TipoAvaliacao) {
  const admin = criarClienteAdmin();
  const { data } = await admin
    .from("avaliacoes")
    .select("codigo, professor_id, media")
    .eq("tipo", tipo)
    .eq("escondida", false);
  const mapa = new Map<string, { soma: number; quantidade: number }>();
  for (const a of data ?? []) {
    const chave = String(tipo === "materia" ? a.codigo : a.professor_id);
    const atual = mapa.get(chave) ?? { soma: 0, quantidade: 0 };
    atual.soma += Number(a.media);
    atual.quantidade++;
    mapa.set(chave, atual);
  }
  return new Map([...mapa].map(([k, v]) => [k, { media: v.soma / v.quantidade, quantidade: v.quantidade }]));
}

export async function ehAdmin(alunoId: string) {
  const { data } = await criarClienteAdmin().from("perfis").select("admin").eq("id", alunoId).maybeSingle();
  return Boolean(data?.admin);
}

// Busca uma matéria que ainda não está no alunusp na página pública do Jupiter.
export async function garantirDisciplina(codigo: string) {
  const admin = criarClienteAdmin();
  const { data } = await admin.from("disciplinas").select("codigo, nome").eq("codigo", codigo).maybeSingle();
  if (data) return data;
  const lida = await buscarDisciplina(codigo);
  if (!lida.nome) return null;
  await admin.from("disciplinas").upsert({
    codigo,
    nome: lida.nome,
    creditos_aula: lida.creditosAula,
    creditos_trabalho: lida.creditosTrabalho,
  });
  return { codigo, nome: lida.nome };
}
