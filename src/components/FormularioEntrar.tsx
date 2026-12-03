"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function FormularioEntrar() {
  const router = useRouter();
  const [numeroUsp, setNumeroUsp] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);

    if (!/^\d{5,9}$/.test(numeroUsp.trim())) {
      setErro("Digite seu Nº USP, só com números.");
      return;
    }
    if (!senha) {
      setErro("Digite sua Senha Única.");
      return;
    }

    setEnviando(true);
    try {
      const resposta = await fetch("/api/entrar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ numeroUsp: numeroUsp.trim(), senha }),
      });
      const dados = await resposta.json().catch(() => ({}));
      if (!resposta.ok) {
        setErro(dados.erro ?? "Não foi possível entrar agora. Tente de novo em alguns minutos.");
        return;
      }
      router.push("/painel");
      router.refresh();
    } catch {
      setErro("Sem conexão. Confira sua internet e tente de novo.");
    } finally {
      setSenha("");
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="rounded-2xl border border-grid bg-white p-5 sm:p-6" noValidate>
      <h2 className="font-display text-2xl font-bold text-ink">Entrar</h2>
      <p className="mt-1 text-sm text-suave">
        Use o mesmo Nº USP e Senha Única do Jupiter. Sua grade aparece assim que você entra.
      </p>

      <label className="mt-5 block text-sm font-bold" htmlFor="numero-usp">Nº USP</label>
      <input
        id="numero-usp"
        inputMode="numeric"
        autoComplete="username"
        value={numeroUsp}
        onChange={(e) => setNumeroUsp(e.target.value)}
        className="mt-1 w-full rounded-lg border border-grid bg-paper px-3 py-2.5 text-base"
        required
      />

      <label className="mt-4 block text-sm font-bold" htmlFor="senha">Senha Única</label>
      <input
        id="senha"
        type="password"
        autoComplete="current-password"
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
        className="mt-1 w-full rounded-lg border border-grid bg-paper px-3 py-2.5 text-base"
        required
      />

      {erro && <p role="alert" className="mt-3 text-sm font-bold text-alerta">{erro}</p>}

      <button
        type="submit"
        disabled={enviando}
        className="mt-5 w-full rounded-lg bg-ink px-4 py-3 font-bold text-white transition hover:bg-[#14205a] disabled:opacity-60"
      >
        {enviando ? "Buscando sua grade…" : "Entrar"}
      </button>

      <p className="mt-4 text-xs leading-relaxed text-suave">
        Sua senha é usada só para buscar seus dados no Jupiter e não fica guardada.
      </p>
    </form>
  );
}
