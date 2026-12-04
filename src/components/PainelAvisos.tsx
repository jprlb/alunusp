import Link from "next/link";
import { EtiquetaTipo, type TipoEvento } from "./EtiquetaTipo";
import { diaEmSP, formatarDia, formatarHora } from "@/lib/calendario";

export type Aviso = {
  id: number;
  tipo: TipoEvento;
  titulo: string;
  codigo: string | null;
  inicio: string;
  dia_inteiro: boolean;
};

export const DIAS_AVISO = 7;

function quando(iso: string) {
  const hoje = diaEmSP(new Date());
  const amanha = diaEmSP(new Date(Date.now() + 86400000));
  const dia = diaEmSP(iso);
  if (dia === hoje) return "Hoje";
  if (dia === amanha) return "Amanhã";
  return formatarDia(iso);
}

export function PainelAvisos({ avisos }: { avisos: Aviso[] }) {
  return (
    <section aria-labelledby="avisos" className="mt-6 rounded-2xl border border-grid bg-white p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="avisos" className="font-display text-lg font-bold text-ink">Próximos {DIAS_AVISO} dias</h2>
        <Link href="/calendario" className="text-sm text-ink underline underline-offset-4">Ver calendário</Link>
      </div>
      {avisos.length === 0 ? (
        <p className="mt-2 text-sm text-suave">Nenhuma prova ou entrega nos próximos {DIAS_AVISO} dias.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {avisos.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <span className="w-20 shrink-0 font-bold capitalize text-ink">{quando(a.inicio)}</span>
              <EtiquetaTipo tipo={a.tipo} />
              <span className="text-texto">
                {a.codigo ? <span className="font-bold">{a.codigo} </span> : null}
                {a.titulo}
              </span>
              {!a.dia_inteiro && <span className="text-suave">{formatarHora(a.inicio)}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
