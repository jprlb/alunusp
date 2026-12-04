import { NextResponse } from "next/server";
import { ErroJupiter, importarDoJupiter, type DadosJupiter } from "@/lib/jupiter";
import { sincronizarEdisciplinas } from "@/lib/calendario";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 120;

// Entrar (ou atualizar a grade) com Nº USP + Senha Única.
// 1. O robô entra no Jupiter e lê nome, email, curso e grade do semestre.
// 2. Se o aluno já está logado (por exemplo, com Google), a grade vai para essa conta.
//    Se não, achamos ou criamos a conta pelo email @usp.br do Jupiter e abrimos a sessão.
//    Assim, Google USP e Nº USP levam sempre à mesma conta.
// 3. A senha é descartada. Ela nunca é salva nem registrada.
export async function POST(request: Request) {
  const corpo = await request.json().catch(() => null);
  const numeroUsp = typeof corpo?.numeroUsp === "string" ? corpo.numeroUsp.trim() : "";
  const senha = typeof corpo?.senha === "string" ? corpo.senha : "";

  if (!/^\d{5,9}$/.test(numeroUsp) || !senha) {
    return NextResponse.json({ erro: "Digite seu Nº USP e sua Senha Única." }, { status: 400 });
  }

  let dados: DadosJupiter;
  try {
    dados = await importarDoJupiter(numeroUsp, senha);
  } catch (e) {
    if (e instanceof ErroJupiter) {
      const status = e.tipo === "senha" ? 401 : e.tipo === "sem-grade" ? 404 : 502;
      console.error(`[jupiter] ${e.tipo}: ${e.message}`);
      return NextResponse.json({ erro: e.message, tipo: e.tipo }, { status });
    }
    console.error("[jupiter] erro inesperado:", (e as Error)?.message);
    return NextResponse.json(
      { erro: "Não conseguimos ler seus dados no Jupiter agora. Tente de novo em alguns minutos." },
      { status: 502 },
    );
  }

  try {
    const supabase = await criarClienteServidor();
    let admin: ReturnType<typeof criarClienteAdmin>;
    try {
      admin = criarClienteAdmin();
    } catch (e) {
      throw Object.assign(e as Error, { etapa: "chave secreta" });
    }

    let alunoId = (await supabase.auth.getUser()).data.user?.id ?? null;

    if (!alunoId) {
      // Conta já ligada a este Nº USP?
      const { data: perfil } = await admin
        .from("perfis")
        .select("id")
        .eq("numero_usp", numeroUsp)
        .maybeSingle();

      let email = dados.email?.toLowerCase() ?? null;
      if (perfil) {
        const { data } = await admin.auth.admin.getUserById(perfil.id);
        email = data.user?.email ?? email;
      }
      email ??= `${numeroUsp}@sem-email.alunusp.invalid`;

      // Cria a conta se ainda não existir (se já existir, o Supabase só avisa).
      await admin.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: { full_name: dados.nome, numero_usp: numeroUsp },
      });

      // Gera um acesso de uso único e abre a sessão aqui mesmo, sem enviar email.
      const { data: link, error: erroLink } = await admin.auth.admin.generateLink({
        type: "magiclink",
        email,
      });
      if (erroLink || !link.properties?.hashed_token)
        throw Object.assign(erroLink ?? new Error("sem token"), { etapa: "gerar acesso" });

      const { data: sessao, error: erroSessao } = await supabase.auth.verifyOtp({
        type: "magiclink",
        token_hash: link.properties.hashed_token,
      });
      if (erroSessao || !sessao.user)
        throw Object.assign(erroSessao ?? new Error("sem sessão"), { etapa: "abrir sessão" });
      alunoId = sessao.user.id;
    }

    await salvarGrade(admin, alunoId, dados);

    // Prazos do e-Disciplinas: guardamos o link do calendário e já buscamos.
    if (dados.linkCalendario) {
      await admin.from("perfis").update({ edisciplinas_link: dados.linkCalendario }).eq("id", alunoId);
      await sincronizarEdisciplinas(admin, alunoId, dados.linkCalendario).catch((e) =>
        console.error("[entrar] e-Disciplinas:", (e as Error)?.message),
      );
    }
    return NextResponse.json({ ok: true, periodos: dados.periodos.map((p) => p.semestre) });
  } catch (e) {
    const err = e as { message?: string; code?: string; etapa?: string };
    const detalhe = [err.etapa, err.code, err.message].filter(Boolean).join(" · ");
    console.error("[entrar] erro ao salvar:", detalhe);
    return NextResponse.json(
      {
        erro: `Lemos sua grade, mas não conseguimos salvar. (${detalhe || "erro desconhecido"})`,
      },
      { status: 500 },
    );
  }
}

async function salvarGrade(
  admin: ReturnType<typeof criarClienteAdmin>,
  alunoId: string,
  dados: DadosJupiter,
) {
  const { error: erroPerfil } = await admin.from("perfis").upsert({
    id: alunoId,
    numero_usp: dados.numeroUsp,
    nome: dados.nome,
    curso: dados.curso,
    unidade: dados.unidade,
    grade_atualizada_em: new Date().toISOString(),
  });
  if (erroPerfil) throw Object.assign(new Error(erroPerfil.message), { code: erroPerfil.code, etapa: "perfis" });

  const disciplinas = new Map(
    dados.periodos.flatMap((p) => p.materias).map((m) => [m.codigo, m] as const),
  );
  if (disciplinas.size) {
    const { error: erroDisc } = await admin.from("disciplinas").upsert(
      [...disciplinas.values()].map((m) => ({
        codigo: m.codigo,
        nome: m.nome,
        creditos_aula: m.creditosAula,
        creditos_trabalho: m.creditosTrabalho,
      })),
      { onConflict: "codigo", ignoreDuplicates: false },
    );
    if (erroDisc) throw Object.assign(new Error(erroDisc.message), { code: erroDisc.code, etapa: "disciplinas" });
  }

  // Troca toda a grade do aluno pela versão nova do Jupiter.
  const { error: erroApagar } = await admin.from("matriculas").delete().eq("aluno_id", alunoId);
  if (erroApagar) throw Object.assign(new Error(erroApagar.message), { code: erroApagar.code, etapa: "matriculas (apagar)" });

  const linhas = dados.periodos.flatMap((p) =>
    p.materias.map((m) => ({
      aluno_id: alunoId,
      codigo: m.codigo,
      semestre: p.semestre,
      horarios: m.horarios,
    })),
  );
  if (linhas.length) {
    const { error: erroMat } = await admin.from("matriculas").insert(linhas);
    if (erroMat) throw Object.assign(new Error(erroMat.message), { code: erroMat.code, etapa: "matriculas" });
  }
}
