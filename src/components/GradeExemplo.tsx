import { GradeSemana, type AulaNaGrade } from "./GradeSemana";

// Grade de exemplo da página inicial.
const aulas: AulaNaGrade[] = [
  { dia: 0, inicio: "08:00", fim: "10:00", codigo: "MAC0110", detalhe: "2/12 faltas" },
  { dia: 2, inicio: "08:00", fim: "10:00", codigo: "MAC0110", detalhe: "2/12 faltas" },
  { dia: 1, inicio: "10:00", fim: "12:00", codigo: "MAT2453", detalhe: "13/18 faltas", tom: "atencao" },
  { dia: 3, inicio: "10:00", fim: "12:00", codigo: "MAT2453", detalhe: "13/18 faltas", tom: "atencao" },
  { dia: 4, inicio: "10:00", fim: "12:00", codigo: "MAT2453", detalhe: "13/18 faltas", tom: "atencao" },
  { dia: 1, inicio: "14:00", fim: "16:00", codigo: "FAP0126", detalhe: "0/12 faltas" },
  { dia: 3, inicio: "14:00", fim: "16:00", codigo: "FAP0126", detalhe: "0/12 faltas" },
];

export function GradeExemplo() {
  return (
    <GradeSemana
      aulas={aulas}
      rotulo="Exemplo de grade horária com contador de faltas"
      legenda="Em Cálculo I você já usou 13 das 18 faltas permitidas. Ainda dá para faltar 5 aulas."
    />
  );
}
