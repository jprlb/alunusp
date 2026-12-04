import Link from "next/link";
import { Rodape } from "@/components/Rodape";

// Moldura das páginas de texto (privacidade, termos, agradecimentos, apoie).
export function PaginaTexto({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <>
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <Link href="/" className="font-display text-2xl font-extrabold text-ink">alunusp</Link>
        <h1 className="mt-8 font-display text-4xl font-bold text-ink">{titulo}</h1>
        <div className="mt-6 space-y-5 text-[1.05rem] leading-relaxed [&_h2]:pt-2 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-4">
          {children}
        </div>
      </main>
      <Rodape />
    </>
  );
}
