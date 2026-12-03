# alunusp

Site para alunos da USP: grade horária, contador de faltas, notas, avaliações de matérias e professores e provas antigas.

Projeto independente de alunos, sem vínculo oficial com a USP.

## Como rodar no seu computador

1. Instale o [Node.js](https://nodejs.org) (versão 20 ou mais nova).
2. Na pasta do projeto, rode `npm install`.
3. Copie `.env.example` para `.env.local` e preencha com os dados do Supabase (opcional: sem ele, o site usa o projeto Supabase padrão do alunusp).
   Para o botão do Google funcionar, ative o provedor Google em Supabase > Authentication > Providers.
4. Rode `npm run dev` e abra http://localhost:3000.

## Ferramentas

- [Next.js](https://nextjs.org): o site (páginas e servidor).
- [Supabase](https://supabase.com): banco de dados e sessões dos alunos.
- [Vercel](https://vercel.com): hospedagem gratuita.

## Como o login funciona

Há duas formas de entrar, e as duas levam à mesma conta:

- **Google USP:** login com a conta Google do email @usp.br (só esse domínio é aceito).
- **Nº USP + Senha Única:** o servidor usa esses dados uma vez para entrar no
JupiterWeb e buscar nome, curso e grade horária. Depois descarta a senha: ela nunca é salva
nem aparece em logs. Essa parte está em `src/app/api/entrar/route.ts`.

## Configuração do Supabase (uma vez)

1. Rode `supabase/schema.sql` inteiro em Supabase > SQL Editor.
2. Na Vercel, crie a variável `SUPABASE_SECRET_KEY` com a chave secreta do Supabase
   (Project Settings > API Keys > secret key) e faça um Redeploy.

## Testar o robô do Jupiter localmente

Defina `CHROME_PATH` com o caminho do Chrome do seu computador em `.env.local`.
O robô fica em `src/lib/jupiter.ts`.

## Organização

- `src/app/page.tsx`: página inicial com o formulário de entrada.
- `src/app/privacidade`: privacidade e termos.
- `src/app/painel`: área do aluno logado.
- `src/components`: pedaços reutilizáveis da interface.
- `src/lib/supabase`: conexão com o Supabase.
