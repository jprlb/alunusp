"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const ABAS = [
  { href: "/painel", nome: "Faltas e grade" },
  { href: "/calendario", nome: "Calendário" },
  { href: "/notas", nome: "Notas" },
  { href: null, nome: "Provas antigas" },
  { href: "/professores", nome: "Professores" },
  { href: "/materias", nome: "Matérias" },
];

export function MenuApp({ username }: { username: string | null }) {
  const [aberto, setAberto] = useState(false);
  const caminho = usePathname();

  useEffect(() => setAberto(false), [caminho]);
  useEffect(() => {
    if (!aberto) return;
    const fechar = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, [aberto]);

  const atual = ABAS.find((a) => a.href && caminho.startsWith(a.href));

  return (
    <header className="sticky top-0 z-40 border-b border-grid bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          aria-controls="menu-abas"
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-grid bg-white text-ink"
        >
          <svg aria-hidden width="18" height="18" viewBox="0 0 18 18">
            {aberto ? (
              <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d="M2 4h14M2 9h14M2 14h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
        </button>
        <Link href="/painel" className="font-display text-xl font-extrabold text-ink">alunusp</Link>
        {atual && <span className="hidden text-sm text-suave sm:inline">/ {atual.nome}</span>}
        {username && <span className="ml-auto text-sm text-suave">@{username}</span>}
      </div>

      {aberto && (
        <>
          <button
            type="button"
            aria-hidden
            tabIndex={-1}
            onClick={() => setAberto(false)}
            className="fixed inset-0 top-[65px] z-40 cursor-default bg-texto/20"
          />
          <nav
            id="menu-abas"
            aria-label="Abas do alunusp"
            className="absolute left-0 right-0 z-50 border-b border-grid bg-white shadow-lg sm:left-6 sm:right-auto sm:top-[60px] sm:w-72 sm:rounded-2xl sm:border"
          >
            <ul className="p-2">
              {ABAS.map((a) => (
                <li key={a.nome}>
                  {a.href ? (
                    <Link
                      href={a.href}
                      aria-current={atual?.href === a.href ? "page" : undefined}
                      className={`flex rounded-lg px-3 py-2.5 ${
                        atual?.href === a.href ? "bg-ink font-bold text-white" : "text-texto hover:bg-ink/5"
                      }`}
                    >
                      {a.nome}
                    </Link>
                  ) : (
                    <span className="flex items-center justify-between rounded-lg px-3 py-2.5 text-suave">
                      {a.nome}
                      <span className="rounded bg-grid px-1.5 py-0.5 text-xs">em breve</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <form action="/auth/sair" method="post" className="border-t border-grid p-2">
              <button className="w-full rounded-lg px-3 py-2.5 text-left text-texto hover:bg-ink/5">Sair</button>
            </form>
          </nav>
        </>
      )}
    </header>
  );
}
