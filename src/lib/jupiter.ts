import "server-only";
import type { Browser, Page } from "puppeteer-core";

// Robô que entra no JupiterWeb com o Nº USP e a Senha Única do aluno e lê a
// grade horária do semestre. Baseado no fluxo do Folki (USPCodeLabSanca).
//
// A senha só existe dentro desta função: não é salva, nem enviada para
// nenhum outro lugar além do próprio Jupiter, nem escrita em logs.

const JUPITER = process.env.JUPITER_URL_TESTE ?? "https://uspdigital.usp.br/jupiterweb";
const LINK_GRADE = "a[href='gradeHoraria?codmnu=4759']";
const DIAS = ["seg", "ter", "qua", "qui", "sex", "sab"] as const;

export type Dia = (typeof DIAS)[number];
export type Horario = { dia: Dia; inicio: string; fim: string };
export type MateriaJupiter = {
  codigo: string;
  nome: string | null;
  creditosAula: number | null;
  creditosTrabalho: number | null;
  horarios: Horario[];
};
export type DadosJupiter = {
  numeroUsp: string;
  nome: string | null;
  email: string | null;
  curso: string | null;
  unidade: string | null;
  semestre: string;
  materias: MateriaJupiter[];
};

export class ErroJupiter extends Error {
  constructor(
    public tipo: "senha" | "fora-do-ar" | "sem-grade" | "inesperado",
    mensagem: string,
  ) {
    super(mensagem);
  }
}

async function abrirNavegador(): Promise<Browser> {
  const puppeteer = (await import("puppeteer-core")).default;
  const local = process.env.CHROME_PATH;
  if (local) {
    return puppeteer.launch({ executablePath: local, headless: true, args: ["--no-sandbox"] });
  }
  const chromium = (await import("@sparticuz/chromium")).default;
  return puppeteer.launch({
    args: await puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }),
    executablePath: await chromium.executablePath(),
    headless: "shell",
  });
}

const texto = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

async function entrar(page: Page, numeroUsp: string, senha: string) {
  try {
    await page.goto(`${JUPITER}/webLogin.jsp`, { timeout: 20000, waitUntil: "domcontentloaded" });
    await page.waitForSelector("input[name='codpes']", { timeout: 15000 });
  } catch {
    throw new ErroJupiter("fora-do-ar", "O Jupiter não respondeu. Ele pode estar fora do ar.");
  }

  await page.type("input[name='codpes']", numeroUsp);
  await page.type("input[name='senusu']", senha);
  await page.keyboard.press("Enter");

  try {
    await page.waitForSelector(LINK_GRADE, { timeout: 15000 });
  } catch {
    const conteudo = (await page.content()).toLowerCase();
    if (conteudo.includes("codpes") || /inv[aá]lid|incorret|senha/.test(conteudo)) {
      throw new ErroJupiter("senha", "Nº USP ou Senha Única incorretos.");
    }
    throw new ErroJupiter("inesperado", "O Jupiter abriu uma página que não esperávamos.");
  }
}

async function lerGrade(page: Page) {
  await page.click(LINK_GRADE);
  try {
    await page.waitForSelector("select option:nth-child(2)", { timeout: 15000 });
  } catch {
    throw new ErroJupiter("sem-grade", "Não encontramos nenhuma grade horária no seu Jupiter.");
  }

  // O último período da lista é o semestre mais recente.
  const opcoes = await page.$$eval("select option", (os) =>
    os.map((o) => (o as HTMLOptionElement).value).filter(Boolean),
  );
  opcoes.sort();
  const semestre = opcoes[opcoes.length - 1];
  await page.select("select", semestre);
  await page.click('input[type="button"][value="Buscar"]');

  try {
    await page.waitForSelector("tr[id='1']", { timeout: 15000 });
  } catch {
    throw new ErroJupiter("sem-grade", "Sua grade deste semestre está vazia no Jupiter.");
  }

  const bruto = await page.evaluate(() => {
    const linhas: { inicio: string; fim: string; celulas: string[] }[] = [];
    for (let i = 1; ; i++) {
      const tr = document.querySelector(`tr[id='${i}']`);
      if (!tr) break;
      const tds = Array.from(tr.querySelectorAll("td")).map((td) => td.textContent ?? "");
      linhas.push({ inicio: tds[0] ?? "", fim: tds[1] ?? "", celulas: tds.slice(2, 8) });
    }
    return {
      linhas,
      curso: document.querySelector("#curso")?.textContent ?? null,
      unidade: document.querySelector("#unidade")?.textContent ?? null,
    };
  });

  const materias = new Map<string, Horario[]>();
  for (const linha of bruto.linhas) {
    linha.celulas.forEach((celula, i) => {
      const codigo = texto(celula).split("-")[0].trim();
      if (!/^[A-Z0-9]{5,8}$/i.test(codigo)) return;
      const lista = materias.get(codigo) ?? [];
      lista.push({ dia: DIAS[i], inicio: texto(linha.inicio), fim: texto(linha.fim) });
      materias.set(codigo, lista);
    });
  }

  const partesCurso = texto(bruto.curso).split(" - ");
  return {
    semestre,
    curso: partesCurso.find((p) => p && isNaN(Number(p))) ?? null,
    unidade: texto(bruto.unidade).split(" - ")[1] ?? null,
    materias: juntarHorariosSeguidos(materias),
  };
}

// O Jupiter mostra uma linha por faixa de horário. Juntamos faixas seguidas
// da mesma matéria no mesmo dia (08:00-09:40 + 09:40-11:20 vira 08:00-11:20).
function juntarHorariosSeguidos(materias: Map<string, Horario[]>) {
  const resultado = new Map<string, Horario[]>();
  for (const [codigo, horarios] of materias) {
    const ordenados = [...horarios].sort((a, b) =>
      a.dia === b.dia ? a.inicio.localeCompare(b.inicio) : DIAS.indexOf(a.dia) - DIAS.indexOf(b.dia),
    );
    const juntos: Horario[] = [];
    for (const h of ordenados) {
      const ultimo = juntos[juntos.length - 1];
      if (ultimo && ultimo.dia === h.dia && ultimo.fim === h.inicio) ultimo.fim = h.fim;
      else juntos.push({ ...h });
    }
    resultado.set(codigo, juntos);
  }
  return resultado;
}

async function lerDadosPessoais(page: Page) {
  try {
    await page.goto(`${JUPITER}/uspDadosPessoaisMostrar?codmnu=4543`, {
      timeout: 15000,
      waitUntil: "load",
    });
    return await page.evaluate(() => {
      const fontes = Array.from(document.querySelectorAll("font")).map((f) => f.textContent ?? "");
      const largas = Array.from(document.querySelectorAll("td[width='77%'] font")).map(
        (f) => f.textContent ?? "",
      );
      const emails = fontes.map((t) => t.trim()).filter((t) => t.includes("@"));
      return {
        nome: largas[1]?.trim() || null,
        email: emails.find((e) => e.toLowerCase().endsWith("usp.br")) ?? emails[0] ?? null,
      };
    });
  } catch {
    return { nome: null, email: null };
  }
}

// Página pública da disciplina no Jupiter: nome e créditos.
export async function buscarDisciplina(codigo: string) {
  try {
    const resposta = await fetch(`${JUPITER}/obterDisciplina?sgldis=${encodeURIComponent(codigo)}`, {
      signal: AbortSignal.timeout(8000),
    });
    const html = new TextDecoder("latin1").decode(await resposta.arrayBuffer());
    const limpo = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
    const nome = limpo.match(
      new RegExp(`Disciplina:\\s*${codigo}\\s*-\\s*(.+?)\\s+(?:Discipline|Cr.ditos|Ativa)`, "i"),
    );
    const aula = limpo.match(/Cr.ditos\s+Aula:\s*(\d+)/i);
    const trabalho = limpo.match(/Cr.ditos\s+Trabalho:\s*(\d+)/i);
    return {
      nome: texto(nome?.[1]) || null,
      creditosAula: aula ? Number(aula[1]) : null,
      creditosTrabalho: trabalho ? Number(trabalho[1]) : null,
    };
  } catch {
    return { nome: null, creditosAula: null, creditosTrabalho: null };
  }
}

export async function importarDoJupiter(numeroUsp: string, senha: string): Promise<DadosJupiter> {
  let navegador: Browser | null = null;
  try {
    navegador = await abrirNavegador();
    const page = await navegador.newPage();
    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
    );

    await entrar(page, numeroUsp, senha);
    const grade = await lerGrade(page);
    const pessoais = await lerDadosPessoais(page);
    await navegador.close();
    navegador = null;

    const materias = await Promise.all(
      [...grade.materias].map(async ([codigo, horarios]) => ({
        codigo,
        horarios,
        ...(await buscarDisciplina(codigo)),
      })),
    );

    return {
      numeroUsp,
      nome: pessoais.nome,
      email: pessoais.email,
      curso: grade.curso,
      unidade: grade.unidade,
      semestre: grade.semestre,
      materias,
    };
  } finally {
    if (navegador) await navegador.close().catch(() => {});
  }
}
