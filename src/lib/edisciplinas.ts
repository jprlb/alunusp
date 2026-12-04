import "server-only";

// Lê o calendário exportado do e-Disciplinas (formato iCalendar) e transforma
// em eventos do alunusp.

export type EventoEdisciplinas = {
  uid: string;
  titulo: string;
  codigo: string | null;
  disciplina: string | null;
  inicio: string; // ISO
  tipo: "entrega" | "prova" | "outro";
  diaInteiro: boolean;
};

// Linhas longas do iCalendar continuam na linha seguinte começando com espaço.
function desdobrar(ics: string) {
  return ics.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
}

function desescapar(v: string) {
  return v.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();
}

function lerData(valor: string, params: string) {
  // 20261205T025900Z | 20261205T025900 (com TZID) | 20261205 (dia inteiro)
  const m = valor.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [, a, me, d, h = "00", mi = "00", s = "00", z] = m;
  if (z) return new Date(`${a}-${me}-${d}T${h}:${mi}:${s}Z`).toISOString();
  // Sem "Z": horário local. O e-Disciplinas usa o horário de São Paulo (UTC-3).
  const fuso = /TZID=/.test(params) && !/Sao_Paulo/.test(params) ? "Z" : "-03:00";
  return new Date(`${a}-${me}-${d}T${h}:${mi}:${s}${fuso}`).toISOString();
}

// Códigos da USP: 3 letras + 4 números (EAE1232) ou 7 números (1201201).
export function codigoDaDisciplina(texto: string | null) {
  return texto?.match(/\b([A-Z]{3}\d{4}|\d{7})\b/)?.[1] ?? null;
}

function limparTitulo(t: string) {
  return t
    .replace(/\s*está marcad[oa]\(a\) para esta data\.?$/i, "")
    .trim();
}

function classificar(titulo: string): EventoEdisciplinas["tipo"] | null {
  if (/^(frequ[eê]ncia|presen[cç]a)\b/i.test(titulo)) return null; // chamada, não é prazo
  if (/\b(prova|p\d\b|exame|avalia[cç][aã]o|quiz|question[aá]rio|teste)\b/i.test(titulo)) return "prova";
  return "entrega";
}

export function lerCalendario(ics: string): EventoEdisciplinas[] {
  const eventos: EventoEdisciplinas[] = [];
  for (const bloco of desdobrar(ics).split("BEGIN:VEVENT").slice(1)) {
    const campos = new Map<string, { params: string; valor: string }>();
    for (const linha of bloco.split("\n")) {
      const m = linha.match(/^([A-Z-]+)((?:;[^:]*)?):(.*)$/);
      if (m && !campos.has(m[1])) campos.set(m[1], { params: m[2], valor: m[3] });
    }
    const uid = campos.get("UID")?.valor;
    const resumo = campos.get("SUMMARY")?.valor;
    const inicio = campos.get("DTSTART");
    if (!uid || !resumo || !inicio) continue;

    const titulo = limparTitulo(desescapar(resumo));
    const tipo = classificar(titulo);
    const data = lerData(inicio.valor.trim(), inicio.params);
    if (!tipo || !data) continue;

    const categoria = campos.get("CATEGORIES")?.valor ? desescapar(campos.get("CATEGORIES")!.valor) : null;
    eventos.push({
      uid: uid.trim(),
      titulo,
      codigo: codigoDaDisciplina(categoria),
      disciplina: categoria,
      inicio: data,
      tipo,
      diaInteiro: /^\d{8}$/.test(inicio.valor.trim()),
    });
  }
  return eventos;
}

export async function baixarCalendario(link: string) {
  const resposta = await fetch(link, { signal: AbortSignal.timeout(10000), cache: "no-store" });
  if (!resposta.ok) throw new Error(`e-Disciplinas respondeu ${resposta.status}`);
  const texto = await resposta.text();
  if (!texto.includes("BEGIN:VCALENDAR")) throw new Error("O link não devolveu um calendário");
  return lerCalendario(texto);
}
