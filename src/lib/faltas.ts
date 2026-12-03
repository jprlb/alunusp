// Regras de frequência: o aluno precisa de 70% de presença.
// 1 crédito-aula = 15 horas de aula no semestre.
export const PRESENCA_MINIMA = 0.7;
export const HORAS_POR_CREDITO = 15;

export type HorarioSalvo = { dia: string; inicio: string; fim: string };

const minutos = (h: string) => {
  const [hh, mm] = h.split(":").map(Number);
  return (hh || 0) * 60 + (mm || 0);
};

export function duracaoHoras(h: HorarioSalvo) {
  return Math.max(0, minutos(h.fim) - minutos(h.inicio)) / 60;
}

// Limite de faltas em horas e, aproximadamente, em aulas (encontros).
export function limiteDeFaltas(creditosAula: number | null, horarios: HorarioSalvo[]) {
  if (!creditosAula) return null;
  const horas = creditosAula * HORAS_POR_CREDITO * (1 - PRESENCA_MINIMA);
  const mediaPorAula = horarios.length
    ? horarios.reduce((t, h) => t + duracaoHoras(h), 0) / horarios.length
    : 0;
  const aulas = mediaPorAula > 0 ? Math.floor(horas / mediaPorAula) : null;
  return { horas, aulas };
}
