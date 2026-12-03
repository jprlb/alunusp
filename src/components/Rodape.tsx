import Link from "next/link";

export function Rodape() {
  return (
    <footer className="mx-auto mt-16 flex max-w-6xl flex-col gap-2 border-t border-grid px-4 py-6 text-sm text-suave sm:flex-row sm:justify-between sm:px-6">
      <p>Projeto independente de alunos. Não é um serviço oficial da USP.</p>
      <Link href="/privacidade" className="underline underline-offset-4">Privacidade e termos</Link>
    </footer>
  );
}
