// Grade horária de exemplo usada na página inicial.
const dias = ["Seg", "Ter", "Qua", "Qui", "Sex"];
const horas = ["08h", "10h", "12h", "14h", "16h", "18h"];

type Aula = {
  dia: number; // 0 = segunda
  inicio: number; // linha da grade (0 = 08h, cada linha = 1h)
  duracao: number;
  codigo: string;
  nome: string;
  faltas: number;
  limite: number;
};

const aulas: Aula[] = [
  { dia: 0, inicio: 0, duracao: 2, codigo: "MAC0110", nome: "Intro. à Computação", faltas: 2, limite: 12 },
  { dia: 2, inicio: 0, duracao: 2, codigo: "MAC0110", nome: "Intro. à Computação", faltas: 2, limite: 12 },
  { dia: 1, inicio: 2, duracao: 2, codigo: "MAT2453", nome: "Cálculo I", faltas: 10, limite: 18 },
  { dia: 3, inicio: 2, duracao: 2, codigo: "MAT2453", nome: "Cálculo I", faltas: 10, limite: 18 },
  { dia: 4, inicio: 2, duracao: 2, codigo: "MAT2453", nome: "Cálculo I", faltas: 10, limite: 18 },
  { dia: 1, inicio: 6, duracao: 2, codigo: "FAP0126", nome: "Física I", faltas: 0, limite: 12 },
  { dia: 3, inicio: 6, duracao: 2, codigo: "FAP0126", nome: "Física I", faltas: 0, limite: 12 },
];

export function GradeExemplo() {
  return (
    <figure
      aria-label="Exemplo de grade horária com contador de faltas"
      className="rounded-2xl border border-grid bg-white p-3 sm:p-4 shadow-[0_1px_0_var(--grid),0_12px_32px_-18px_rgba(27,42,107,0.35)]"
    >
      <div
        className="grid text-[10px] sm:text-xs"
        style={{
          gridTemplateColumns: "2rem repeat(5, minmax(0, 1fr))",
          gridTemplateRows: "1.6rem repeat(11, 1.55rem)",
        }}
      >
        {dias.map((d, i) => (
          <div key={d} className="text-center font-bold text-ink" style={{ gridColumn: i + 2, gridRow: 1 }}>
            {d}
          </div>
        ))}
        {horas.map((h, i) => (
          <div key={h} className="pr-1 text-right text-suave" style={{ gridColumn: 1, gridRow: i * 2 + 2 }}>
            {h}
          </div>
        ))}
        {Array.from({ length: 11 * 5 }).map((_, i) => (
          <div
            key={i}
            aria-hidden
            className="border-t border-grid"
            style={{ gridColumn: (i % 5) + 2, gridRow: Math.floor(i / 5) + 2 }}
          />
        ))}
        {aulas.map((a, i) => {
          const perto = a.faltas / a.limite >= 0.5;
          return (
            <div
              key={i}
              className="entra-aula relative z-10 m-[2px] flex flex-col justify-between overflow-hidden rounded-md bg-ink px-1.5 py-1 text-white"
              style={{
                gridColumn: a.dia + 2,
                gridRow: `${a.inicio + 2} / span ${a.duracao}`,
                animationDelay: `${i * 70}ms`,
              }}
            >
              <span className="truncate font-bold leading-tight">{a.codigo}</span>
              <span
                className={`self-start rounded px-1 leading-tight ${
                  perto ? "bg-marca text-texto" : "bg-white/15"
                }`}
              >
                {a.faltas}/{a.limite} faltas
              </span>
            </div>
          );
        })}
      </div>
      <figcaption className="mt-3 text-sm text-suave">
        Em Cálculo I você já usou 10 das 18 faltas permitidas. Ainda dá para faltar 8 aulas.
      </figcaption>
    </figure>
  );
}
