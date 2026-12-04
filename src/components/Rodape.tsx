import Link from "next/link";

export function Rodape() {
  const link = "underline-offset-4 hover:underline";
  return (
    <footer className="mx-auto mt-16 flex max-w-6xl flex-col gap-3 border-t border-grid px-4 py-6 text-sm text-suave sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <p>Projeto independente de alunos. Não é um serviço oficial da USP.</p>
      <nav aria-label="Rodapé" className="flex flex-wrap gap-x-5 gap-y-2">
        <Link href="/privacidade" className={link}>Privacidade</Link>
        <Link href="/termos" className={link}>Termos de serviço</Link>
        <Link href="/agradecimentos" className={link}>Agradecimentos</Link>
        <Link href="/apoie" className={`${link} font-bold text-ink`}>Apoie com Pix</Link>
      </nav>
    </footer>
  );
}
