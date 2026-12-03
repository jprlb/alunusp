import { NextResponse } from "next/server";

// Login do alunusp com Nº USP + Senha Única.
//
// Fluxo planejado (passo 2 do plano):
// 1. Entrar no JupiterWeb com o Nº USP e a senha recebidos.
// 2. Ler nome, curso e grade horária do semestre.
// 3. Criar ou encontrar o aluno no Supabase e abrir a sessão do alunusp.
// 4. Descartar a senha. Ela nunca é salva nem registrada em logs.
export async function POST(request: Request) {
  const corpo = await request.json().catch(() => null);
  const numeroUsp = typeof corpo?.numeroUsp === "string" ? corpo.numeroUsp.trim() : "";
  const senha = typeof corpo?.senha === "string" ? corpo.senha : "";

  if (!/^\d{5,9}$/.test(numeroUsp) || !senha) {
    return NextResponse.json({ erro: "Digite seu Nº USP e sua Senha Única." }, { status: 400 });
  }

  return NextResponse.json(
    { erro: "A importação do Jupiter ainda está em construção. Volte em breve." },
    { status: 503 },
  );
}
