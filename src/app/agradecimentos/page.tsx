import { PaginaTexto } from "@/components/PaginaTexto";

export const metadata = { title: "Agradecimentos · alunusp" };

const PROJETOS = [
  {
    nome: "USPY",
    link: "https://github.com/Projeto-USPY",
    texto: "Projeto de alunos que mostrou que dá para organizar a vida acadêmica a partir dos dados do Jupiter.",
  },
  {
    nome: "Folki",
    link: "https://github.com/USPCodeLabSanca/folki-mobile",
    texto: "Do USPCodeLab São Carlos. O jeito de importar a grade do Jupiter com o Nº USP veio do código aberto deles.",
  },
];

export default function Agradecimentos() {
  return (
    <PaginaTexto titulo="Agradecimentos">
      <p>O alunusp só existe porque outros alunos abriram o caminho antes. Obrigado a:</p>
      <ul className="!list-none !pl-0 space-y-4">
        {PROJETOS.map((p) => (
          <li key={p.nome} className="rounded-2xl border border-grid bg-white p-4">
            <a href={p.link} target="_blank" rel="noreferrer" className="font-display text-xl font-bold">
              {p.nome}
            </a>
            <p className="mt-1 text-base text-suave">{p.texto}</p>
          </li>
        ))}
      </ul>
      <h2>Quem ajuda o alunusp</h2>
      <p>
        Esta lista vai crescer com quem contribuir com código, provas antigas, ideias e doações.
        Quer ajudar? Fale com a gente.
      </p>
    </PaginaTexto>
  );
}
