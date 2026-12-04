export function Busca({ acao, valor, placeholder }: { acao: string; valor: string; placeholder: string }) {
  return (
    <form action={acao} role="search" className="flex gap-2">
      <input
        name="q"
        defaultValue={valor}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 rounded-lg border border-grid bg-white px-3 py-2.5 text-base"
      />
      <button className="rounded-lg bg-ink px-4 py-2.5 font-bold text-white hover:bg-[#14205a]">Buscar</button>
    </form>
  );
}

export function Nota({ media, quantidade }: { media?: number; quantidade?: number }) {
  if (!quantidade) return <span className="text-sm text-suave">sem avaliações</span>;
  return (
    <span className="whitespace-nowrap text-sm">
      <strong className="font-display text-lg text-ink">{(Math.round((media ?? 0) * 10) / 10).toLocaleString("pt-BR")}</strong>
      <span className="text-suave"> · {quantidade}</span>
    </span>
  );
}
