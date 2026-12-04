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
  periodos: { semestre: string; materias: MateriaJupiter[] }[];
  // Link privado do calendário do e-Disciplinas (só leitura de prazos), ou null.
  linkCalendario: string | null;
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

// Converte o texto do período do Jupiter ("2026/2", "2º Semestre de 2026"...) em "2026.2".
export function normalizarPeriodo(texto: string, valor: string) {
  const ano = texto.match(/(20\d{2})/)?.[1];
  if (ano) {
    const resto = texto.replace(ano, " ");
    const termo = resto.match(/(?:^|\D)([12])(?:\D|$)/)?.[1];
    if (termo) return `${ano}.${termo}`;
    return ano;
  }
  return texto.trim() || valor;
}

// Ordena "2026.2" depois de "2026.1" e antes de "2027.1".
const chavePeriodo = (p: string) => p.padEnd(6, "0");

type PeriodoLido = {
  semestre: string;
  materias: Map<string, Horario[]>;
  curso: string | null;
  unidade: string | null;
};

async function lerPeriodo(page: Page, valor: string, semestre: string): Promise<PeriodoLido> {
  // Remove a tabela anterior para saber quando a nova chegou.
  await page.evaluate(() => document.querySelectorAll("tr[id]").forEach((tr) => tr.removeAttribute("id")));
  if (valor) await page.select("select[data-alunusp='periodo']", valor);
  await page.click('input[type="button"][value="Buscar"]');

  let linhasBrutas: { inicio: string; fim: string; celulas: string[] }[] = [];
  let curso: string | null = null;
  let unidade: string | null = null;
  try {
    await page.waitForSelector("tr[id='1']", { timeout: 12000 });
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
    linhasBrutas = bruto.linhas;
    curso = bruto.curso;
    unidade = bruto.unidade;
  } catch {
    // Período sem aulas cadastradas.
  }

  const materias = new Map<string, Horario[]>();
  for (const linha of linhasBrutas) {
    linha.celulas.forEach((celula, i) => {
      const codigo = texto(celula).split("-")[0].trim();
      if (!/^[A-Z0-9]{5,8}$/i.test(codigo)) return;
      const lista = materias.get(codigo) ?? [];
      lista.push({ dia: DIAS[i], inicio: texto(linha.inicio), fim: texto(linha.fim) });
      materias.set(codigo, lista);
    });
  }
  return { semestre, materias: juntarHorariosSeguidos(materias), curso, unidade };
}

// Lê os dois períodos mais recentes do Jupiter (normalmente o atual e o próximo).
async function lerGrades(page: Page) {
  await page.click(LINK_GRADE);
  try {
    await page.waitForSelector('input[type="button"][value="Buscar"]', { timeout: 15000 });
  } catch {
    throw new ErroJupiter("sem-grade", "Não encontramos nenhuma grade horária no seu Jupiter.");
  }

  // A página tem mais de um <select> (curso/habilitação e período). Marcamos o
  // que tem anos nas opções como o seletor de período.
  const opcoes = await page.evaluate(() => {
    const selects = Array.from(document.querySelectorAll("select"));
    const alvo = selects.find((s) =>
      Array.from(s.options).some((o) => /20\d{2}/.test(o.textContent ?? "")),
    );
    if (!alvo) return [];
    alvo.setAttribute("data-alunusp", "periodo");
    return Array.from(alvo.options).map((o) => ({ valor: o.value, texto: o.textContent ?? "" }));
  });

  const lista = opcoes
    .filter((o) => o.valor)
    .map((o) => ({ valor: o.valor, semestre: normalizarPeriodo(o.texto, o.valor) }))
    .sort((x, y) => chavePeriodo(x.semestre).localeCompare(chavePeriodo(y.semestre)));

  // Sem seletor de período (o normal hoje): lemos a grade que o Jupiter mostra,
    // que é a do período atual dele.
  if (!lista.length) {
    const semestre = "atual";
    lista.push({ valor: "", semestre });
  }

  const periodos: PeriodoLido[] = [];
  for (const o of lista.slice(-2)) periodos.push(await lerPeriodo(page, o.valor, o.semestre));

  const comAulas = periodos.filter((p) => p.materias.size > 0);
  if (!comAulas.length) {
    throw new ErroJupiter("sem-grade", "Sua grade está vazia no Jupiter.");
  }

  const base = comAulas.find((p) => p.curso) ?? comAulas[0];
  const partesCurso = texto(base.curso).split(" - ");
  return {
    curso: partesCurso.find((p) => p && isNaN(Number(p))) ?? null,
    unidade: texto(base.unidade).split(" - ")[1] ?? null,
    periodos: comAulas,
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

const ENTIDADES: Record<string, string> = {
  nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">",
  aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú",
  Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú",
  atilde: "ã", otilde: "õ", Atilde: "Ã", Otilde: "Õ",
  acirc: "â", ecirc: "ê", ocirc: "ô", Acirc: "Â", Ecirc: "Ê", Ocirc: "Ô",
  agrave: "à", Agrave: "À", ccedil: "ç", Ccedil: "Ç", uuml: "ü", ordm: "º", ordf: "ª",
};

function decodificarEntidades(html: string) {
  return html
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, nome) => ENTIDADES[nome] ?? m);
}

// Página pública da disciplina no Jupiter: nome e créditos.
export async function buscarDisciplina(codigo: string) {
  try {
    const resposta = await fetch(`${JUPITER}/obterDisciplina?sgldis=${encodeURIComponent(codigo)}`, {
      signal: AbortSignal.timeout(8000),
    });
    const tipo = resposta.headers.get("content-type") ?? "";
    const charset = /utf-?8/i.test(tipo) ? "utf-8" : "latin1";
    const html = decodificarEntidades(new TextDecoder(charset).decode(await resposta.arrayBuffer()));

    // O nome vem logo depois de "Disciplina: CODIGO - " e termina na próxima tag HTML.
    const nome = html.match(new RegExp(`Disciplina:\\s*(?:<[^>]*>\\s*)*${codigo}\\s*-\\s*([^<]+)`, "i"));
    const limpo = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const aula = limpo.match(/Cr[ée]ditos\s+Aula:\s*(\d+)/i);
    const trabalho = limpo.match(/Cr[ée]ditos\s+Trabalho:\s*(\d+)/i);
    return {
      nome: texto(nome?.[1]) || null,
      creditosAula: aula ? Number(aula[1]) : null,
      creditosTrabalho: trabalho ? Number(trabalho[1]) : null,
    };
  } catch {
    return { nome: null, creditosAula: null, creditosTrabalho: null };
  }
}

const EDISCIPLINAS = process.env.EDISCIPLINAS_URL_TESTE ?? "https://edisciplinas.usp.br";

// Entra no e-Disciplinas (login USP pelo Shibboleth, com o mesmo Nº USP e Senha
// Única) e gera o link de exportação do calendário. Com esse link o alunusp
// atualiza os prazos depois, sem precisar da senha. Falhas aqui não impedem o
// login no alunusp: só deixam o calendário sem os prazos do e-Disciplinas.
async function obterLinkCalendarioEdisciplinas(page: Page, numeroUsp: string, senha: string) {
  try {
    await page.goto(`${EDISCIPLINAS}/auth/shibboleth`, { timeout: 20000, waitUntil: "domcontentloaded" });
    await page.waitForSelector("input[name='j_username']", { timeout: 15000 });
    await page.type("input[name='j_username']", numeroUsp);
    await page.type("input[name='j_password']", senha);
    await Promise.all([
      page.waitForNavigation({ timeout: 20000, waitUntil: "domcontentloaded" }).catch(() => {}),
      page.click("[name='_eventId_proceed']"),
    ]);

    // Tela de consentimento do login USP (aparece às vezes no primeiro acesso).
    for (let i = 0; i < 2 && page.url().includes("idpcafe.usp.br"); i++) {
      const aceitar = await page.$("[name='_eventId_proceed']");
      if (!aceitar) break;
      await Promise.all([
        page.waitForNavigation({ timeout: 20000, waitUntil: "domcontentloaded" }).catch(() => {}),
        aceitar.click(),
      ]);
    }

    await page.waitForFunction(
      () => !location.hostname.includes("idpcafe") && !!(window as unknown as { M?: { cfg?: { sesskey?: string } } }).M?.cfg?.sesskey,
      { timeout: 20000 },
    );

    return await page.evaluate(async () => {
      const cfg = (window as unknown as { M: { cfg: { sesskey: string; wwwroot?: string } } }).M.cfg;
      const sesskey = cfg.sesskey;
      const dados = new FormData();
      dados.append("sesskey", sesskey);
      dados.append("_qf__core_calendar_export_form", "1");
      dados.append("events[exportevents]", "all");
      dados.append("period[timeperiod]", "recentupcoming");
      dados.append("generateurl", "1");
      const resposta = await fetch(`${cfg.wwwroot ?? ""}/calendar/export.php`, { method: "POST", body: dados, credentials: "include" });
      const html = await resposta.text();
      const achado = html.match(/https?:\/\/[^"'<\s]+\/calendar\/export_execute\.php\?[^"'<\s]+/);
      return achado ? achado[0].replace(/&amp;/g, "&") : null;
    });
  } catch (e) {
    console.error("[edisciplinas] não foi possível obter o link do calendário:", (e as Error)?.message);
    return null;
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
    const grade = await lerGrades(page);
    const pessoais = await lerDadosPessoais(page);
    const linkCalendario = await obterLinkCalendarioEdisciplinas(page, numeroUsp, senha);
    await navegador.close();
    navegador = null;

    const codigos = [...new Set(grade.periodos.flatMap((p) => [...p.materias.keys()]))];
    const infos = new Map(
      await Promise.all(codigos.map(async (c) => [c, await buscarDisciplina(c)] as const)),
    );

    return {
      numeroUsp,
      nome: pessoais.nome,
      email: pessoais.email,
      curso: grade.curso,
      unidade: grade.unidade,
      linkCalendario,
      periodos: grade.periodos.map((p) => ({
        semestre: p.semestre,
        materias: [...p.materias].map(([codigo, horarios]) => ({
          codigo,
          horarios,
          ...infos.get(codigo)!,
        })),
      })),
    };
  } finally {
    if (navegador) await navegador.close().catch(() => {});
  }
}
