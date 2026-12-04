// Regras de frequência (Regimento Geral da USP): o aluno precisa de 70% de
// presença (art. 84), e 1 crédito-aula = 15 horas-aula no semestre.
// A hora-aula da USP tem 50 minutos: um encontro de 1h40 vale 2 horas-aula.
export const PRESENCA_MINIMA = 0.7;
export const HORAS_AULA_POR_CREDITO = 15;
export const MINUTOS_POR_HORA_AULA = 50;
// A partir de quanto do limite usado o site avisa o aluno.
export const ALERTA_LIMITE = 0.7;

export type HorarioSalvo = { dia: string; inicio: string; fim: string };

const minutos = (h: string) => {
  const [hh, mm] = h.split(":").map(Number);
  return (hh || 0) * 60 + (mm || 0);
};

export function duracaoHoras(h: HorarioSalvo) {
  return Math.max(0, minutos(h.fim) - minutos(h.inicio)) / 60;
}

// Quantas aulas (encontros) o aluno pode faltar na matéria.
// Total de horas-aula = créditos-aula × 15. Dividimos pelas horas-aula de um
// encontro para saber quantos encontros há no semestre, e 30% deles é o limite.
// Ex.: 4 créditos, encontros de 1h40 (2 h-a) -> 60 / 2 = 30 encontros -> 9 faltas.
export function limiteDeFaltas(creditosAula: number | null, horarios: HorarioSalvo[]) {
  if (!creditosAula || !horarios.length) return null;
  const mediaMin = (horarios.reduce((t, h) => t + duracaoHoras(h), 0) / horarios.length) * 60;
  const horasAulaPorEncontro = Math.max(1, Math.round(mediaMin / MINUTOS_POR_HORA_AULA));
  const encontros = (creditosAula * HORAS_AULA_POR_CREDITO) / horasAulaPorEncontro;
  return Math.floor(encontros * (1 - PRESENCA_MINIMA));
}

export type SituacaoFaltas = "ok" | "atencao" | "estourou";

export function situacao(faltas: number, limite: number | null): SituacaoFaltas {
  if (!limite) return "ok";
  if (faltas > limite) return "estourou";
  if (faltas >= limite * ALERTA_LIMITE) return "atencao";
  return "ok";
}
