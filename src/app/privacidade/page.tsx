import Link from "next/link";
import { Rodape } from "@/components/Rodape";

export const metadata = { title: "Privacidade e termos · alunusp" };

export default function Privacidade() {
  return (
    <>
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <Link href="/" className="font-display text-2xl font-extrabold text-ink">alunusp</Link>
        <h1 className="mt-8 font-display text-4xl font-bold text-ink">Privacidade e termos</h1>

        <div className="mt-6 space-y-5 text-[1.05rem] leading-relaxed">
          <p>
            O alunusp é um projeto independente feito por alunos. Ele não tem vínculo oficial com a
            Universidade de São Paulo.
          </p>

          <h2 className="pt-2 font-display text-2xl font-bold text-ink">O que guardamos</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Seu email @usp.br (quando você entra com Google), Nº USP, nome e curso, para identificar sua conta.</li>
            <li>As matérias, horários, faltas e notas que você importa ou cadastra.</li>
            <li>As avaliações e comentários que você publica sobre matérias e professores.</li>
          </ul>

          <h2 className="pt-2 font-display text-2xl font-bold text-ink">O que não guardamos</h2>
          <p>
            Nunca guardamos sua Senha Única. Ela é usada só no momento em que você entra, para buscar
            sua grade no Jupiter, e é descartada logo em seguida. Ela também não aparece em nenhum
            registro do sistema.
          </p>

          <h2 className="pt-2 font-display text-2xl font-bold text-ink">Provas enviadas</h2>
          <p>
            Provas enviadas por alunos são revisadas antes de serem publicadas. Se você é autor de um
            material publicado e quer removê-lo, escreva para nós e ele será retirado.
          </p>

          <h2 className="pt-2 font-display text-2xl font-bold text-ink">Excluir sua conta</h2>
          <p>Você pode pedir a exclusão da conta e de todos os seus dados a qualquer momento.</p>
        </div>
      </main>
      <Rodape />
    </>
  );
}
