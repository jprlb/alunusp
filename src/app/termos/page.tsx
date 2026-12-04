import Link from "next/link";
import { PaginaTexto } from "@/components/PaginaTexto";

export const metadata = { title: "Termos de serviço · alunusp" };

export default function Termos() {
  return (
    <PaginaTexto titulo="Termos de serviço">
      <p>
        Ao usar o alunusp você concorda com estas regras. Elas existem para o site continuar útil e
        respeitoso para todo mundo. Como tratamos seus dados está na página de{" "}
        <Link href="/privacidade">privacidade</Link>.
      </p>

      <h2>O que é o alunusp</h2>
      <p>
        Um projeto independente e gratuito, feito por alunos, sem vínculo oficial com a USP. As
        informações vêm do Jupiter, do e-Disciplinas e dos próprios alunos, e podem ter erros.
        Confira sempre datas, faltas e notas nos sistemas oficiais.
      </p>

      <h2>Sua conta</h2>
      <ul>
        <li>Só alunos da USP podem entrar, com a conta @usp.br ou com Nº USP e Senha Única.</li>
        <li>A conta é pessoal. Não entre com os dados de outra pessoa.</li>
      </ul>

      <h2>Avaliações e comentários</h2>
      <ul>
        <li>Avalie a matéria e a aula, não a pessoa. Críticas são bem-vindas quando são sobre o ensino.</li>
        <li>
          Não são permitidos ataques pessoais, ofensas, discriminação, ameaças, exposição da vida
          privada de alguém nem acusações sem base.
        </li>
        <li>Uma avaliação por aluno para cada matéria e cada professor. Você pode editar a sua quando quiser.</li>
        <li>
          As avaliações são publicadas sem o seu nome, mas a moderação pode esconder qualquer
          avaliação que quebre estas regras e suspender contas que insistirem.
        </li>
        <li>Qualquer pessoa pode denunciar uma avaliação pelo botão &quot;Denunciar&quot;.</li>
      </ul>

      <h2>Provas antigas</h2>
      <ul>
        <li>Envie só material que você tem o direito de compartilhar.</li>
        <li>Tudo o que é enviado passa por revisão antes de ser publicado.</li>
        <li>Se você é autor de um material publicado e quer removê-lo, ele será retirado a seu pedido.</li>
      </ul>

      <h2>Mudanças</h2>
      <p>
        Estes termos podem mudar conforme o site cresce. Mudanças importantes serão avisadas no
        próprio site.
      </p>
    </PaginaTexto>
  );
}
