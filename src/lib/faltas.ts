// Regras de frequência: o aluno precisa de 70% de presença.
// 1 crédito-aula = 15 horas de aula no semestre.
export const PRESENCA_MINIMA = 0.7;
export const HORAS_POR_CREDITO = 15;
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
// Total de horas = créditos-aula × 15; dividimos pela duração média de um encontro
// para saber quantos encontros há no semestre, e 30% deles é o limite.
export function limiteDeFaltas(creditosAula: number | null, horarios: HorarioSalvo[]) {
  if (!creditosAula || !horarios.length) return null;
  const media = horarios.reduce((t, h) => t + duracaoHoras(h), 0) / horarios.length;
  if (media <= 0) return null;
  const encontros = (creditosAula * HORAS_POR_CREDITO) / media;
  return Math.floor(encontros * (1 - PRESENCA_MINIMA));
}

export type SituacaoFaltas = "ok" | "atencao" | "estourou";

export function situacao(faltas: number, limite: number | null): SituacaoFaltas {
  if (!limite) return "ok";
  if (faltas > limite) return "estourou";
  if (faltas >= limite * ALERTA_LIMITE) return "atencao";
  return "ok";
}
