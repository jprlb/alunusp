// Grade horária semanal desenhada em CSS grid. Cada linha da grade = 30 min.
export type AulaNaGrade = {
  dia: number; // 0 = segunda ... 5 = sábado
  inicio: string; // "08:00"
  fim: string; // "09:40"
  codigo: string;
  detalhe?: string;
  tom?: "ok" | "atencao" | "estourou";
};

const NOMES_DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function minutos(h: string) {
  const [hh, mm] = h.split(":").map(Number);
  return (hh || 0) * 60 + (mm || 0);
}

export function GradeSemana({
  aulas,
  legenda,
  rotulo,
}: {
  aulas: AulaNaGrade[];
  legenda?: React.ReactNode;
  rotulo: string;
}) {
  const temSabado = aulas.some((a) => a.dia === 5);
  const dias = temSabado ? 6 : 5;
  const primeira = Math.min(8 * 60, ...aulas.map((a) => minutos(a.inicio)));
  const ultima = Math.max(18 * 60, ...aulas.map((a) => minutos(a.fim)));
  const inicioGrade = Math.floor(primeira / 60) * 60;
  const fimGrade = Math.ceil(ultima / 60) * 60;
  const linhas = (fimGrade - inicioGrade) / 30;
  const linhaDe = (h: string) => Math.round((minutos(h) - inicioGrade) / 30) + 2;
  const horas = Array.from({ length: (fimGrade - inicioGrade) / 120 + 1 }, (_, i) => inicioGrade + i * 120);

  return (
    <figure
      aria-label={rotulo}
      className="rounded-2xl border border-grid bg-white p-3 shadow-[0_1px_0_var(--grid),0_12px_32px_-18px_rgba(27,42,107,0.35)] sm:p-4"
    >
      <div
        className="grid text-[10px] sm:text-xs"
        style={{
          gridTemplateColumns: `2rem repeat(${dias}, minmax(0, 1fr))`,
          gridTemplateRows: `1.6rem repeat(${linhas}, 0.78rem)`,
        }}
      >
        {NOMES_DIAS.slice(0, dias).map((d, i) => (
          <div key={d} className="text-center font-bold text-ink" style={{ gridColumn: i + 2, gridRow: 1 }}>
            {d}
          </div>
        ))}
        {horas.map((m) => (
          <div
            key={m}
            className="pr-1 text-right leading-none text-suave"
            style={{ gridColumn: 1, gridRow: `${(m - inicioGrade) / 30 + 2} / span 2` }}
          >
            {String(m / 60).padStart(2, "0")}h
          </div>
        ))}
        {Array.from({ length: (linhas / 2) * dias }).map((_, i) => (
          <div
            key={i}
            aria-hidden
            className="border-t border-grid"
            style={{ gridColumn: (i % dias) + 2, gridRow: `${Math.floor(i / dias) * 2 + 2} / span 2` }}
          />
        ))}
        {aulas.map((a, i) => (
          <div
            key={i}
            className="entra-aula relative z-10 m-[2px] flex flex-col justify-between overflow-hidden rounded-md bg-ink px-1.5 py-1 text-white"
            style={{
              gridColumn: a.dia + 2,
              gridRow: `${linhaDe(a.inicio)} / ${Math.max(linhaDe(a.fim), linhaDe(a.inicio) + 1)}`,
              animationDelay: `${i * 60}ms`,
            }}
            title={`${a.codigo} · ${a.inicio}–${a.fim}`}
          >
            <span className="truncate font-bold leading-tight">{a.codigo}</span>
            {a.detalhe && (
              <span
                className={`self-start truncate rounded px-1 leading-tight ${
                  a.tom === "estourou"
                    ? "bg-alerta text-white"
                    : a.tom === "atencao"
                      ? "bg-marca text-texto"
                      : "bg-white/15"
                }`}
              >
                {a.detalhe}
              </span>
            )}
          </div>
        ))}
      </div>
      {legenda && <figcaption className="mt-3 text-sm text-suave">{legenda}</figcaption>}
    </figure>
  );
}
