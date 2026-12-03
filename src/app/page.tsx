import { Suspense } from "react";
import { FormularioEntrar } from "@/components/FormularioEntrar";
import { GradeExemplo } from "@/components/GradeExemplo";
import { Rodape } from "@/components/Rodape";

const recursos = [
  {
    titulo: "Grade e faltas",
    texto: "Entre com sua Senha Única e suas matérias aparecem sozinhas. Veja quantas faltas ainda pode ter em cada uma.",
  },
  {
    titulo: "Notas e médias",
    texto: "Lance as notas de provas e trabalhos e monte a fórmula de média de cada disciplina.",
  },
  {
    titulo: "Matérias e professores",
    texto: "Leia e escreva avaliações de 0 a 10 sobre didática, carga de trabalho e provas.",
  },
  {
    titulo: "Provas antigas",
    texto: "Encontre provas de semestres anteriores e envie as que você tiver.",
  },
];

export default function Inicio() {
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center px-4 pt-6 sm:px-6">
        <span className="font-display text-2xl font-extrabold tracking-tight text-ink">alunusp</span>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="grid items-start gap-8 pt-10 lg:grid-cols-[1.15fr_1fr] lg:gap-x-10 lg:pt-16">
          <div className="lg:col-start-1">
            <h1 className="font-display text-[2.6rem] font-extrabold leading-[1.02] tracking-tight text-ink sm:text-6xl">
              Sua semana na USP, sem planilha.
            </h1>
            <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-suave">
              Grade, faltas, notas e provas antigas num lugar só. Feito por alunos, para alunos.
            </p>
          </div>
          <div className="lg:sticky lg:top-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-24">
            <Suspense>
              <FormularioEntrar />
            </Suspense>
          </div>
          <div className="lg:col-start-1">
            <GradeExemplo />
          </div>
        </section>

        <section aria-labelledby="o-que-tem" className="mt-20">
          <h2 id="o-que-tem" className="font-display text-3xl font-bold text-ink">O que dá para fazer</h2>
          <dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {recursos.map((r) => (
              <div key={r.titulo} className="border-l-4 border-marca pl-4">
                <dt className="font-bold text-texto">{r.titulo}</dt>
                <dd className="mt-1 max-w-[36rem] leading-relaxed text-suave">{r.texto}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <Rodape />
    </>
  );
}
