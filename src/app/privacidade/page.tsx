import Link from "next/link";
import { PaginaTexto } from "@/components/PaginaTexto";

export const metadata = { title: "Privacidade · alunusp" };

export default function Privacidade() {
  return (
    <PaginaTexto titulo="Privacidade">
      <p>
        O alunusp é um projeto independente feito por alunos. Ele não tem vínculo oficial com a
        Universidade de São Paulo. As regras de uso estão nos <Link href="/termos">termos de serviço</Link>.
      </p>

      <h2>O que guardamos</h2>
      <ul>
        <li>Seu email @usp.br, Nº USP, nome e curso, para identificar sua conta.</li>
        <li>As matérias, horários, faltas, notas e prazos que você importa ou cadastra.</li>
        <li>
          Um link de leitura do seu calendário do e-Disciplinas, que só mostra os prazos e serve
          para atualizar seu calendário aqui.
        </li>
        <li>As avaliações que você publica sobre matérias e professores.</li>
      </ul>

      <h2>O que não guardamos</h2>
      <p>
        Nunca guardamos sua Senha Única. Ela é usada só no momento em que você entra, para buscar
        sua grade no Jupiter e seus prazos no e-Disciplinas, e é descartada logo em seguida. Ela
        também não aparece em nenhum registro do sistema.
      </p>

      <h2>Quem vê o quê</h2>
      <ul>
        <li>Faltas, notas, grade e calendário são só seus.</li>
        <li>
          Avaliações de matérias e professores aparecem para todos sem o seu nome nem o seu
          username. Só a moderação consegue ligar uma avaliação a uma conta, e só para tratar
          denúncias.
        </li>
      </ul>

      <h2>Excluir sua conta</h2>
      <p>Você pode pedir a exclusão da conta e de todos os seus dados a qualquer momento.</p>
    </PaginaTexto>
  );
}
