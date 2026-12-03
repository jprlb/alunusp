"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { supabaseConfigurado } from "@/lib/supabase/config";

const errosDaUrl: Record<string, string> = {
  "email-nao-usp": "Use sua conta Google do email @usp.br. Outras contas não são aceitas.",
  login: "Não foi possível entrar com o Google. Tente de novo.",
};

export function FormularioEntrar() {
  const router = useRouter();
  const params = useSearchParams();
  const erroUrl = errosDaUrl[params.get("erro") ?? ""] ?? null;
  const [numeroUsp, setNumeroUsp] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrarComGoogle() {
    setErro(null);
    if (!supabaseConfigurado) {
      setErro("O login com Google ainda não está ligado neste ambiente.");
      return;
    }
    const supabase = criarClienteNavegador();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: { hd: "usp.br", prompt: "select_account" },
      },
    });
    if (error) setErro("Não foi possível abrir o login do Google. Tente de novo.");
  }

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
      <p className="mt-1 text-sm text-suave">Use sua conta Google do email @usp.br.</p>

      <button
        type="button"
        onClick={entrarComGoogle}
        className="mt-5 flex w-full items-center justify-center gap-3 rounded-lg bg-ink px-4 py-3 font-bold text-white transition hover:bg-[#14205a]"
      >
        <svg aria-hidden width="18" height="18" viewBox="0 0 48 48">
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
        </svg>
        Entrar com Google USP
      </button>

      <div className="my-6 flex items-center gap-3 text-xs text-suave">
        <span className="h-px flex-1 bg-grid" />
        ou entre com o Nº USP e já importe sua grade
        <span className="h-px flex-1 bg-grid" />
      </div>

      <label className="block text-sm font-bold" htmlFor="numero-usp">Nº USP</label>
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

      {(erro ?? erroUrl) && (
        <p role="alert" className="mt-3 text-sm font-bold text-alerta">{erro ?? erroUrl}</p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="mt-5 w-full rounded-lg border-2 border-ink px-4 py-3 font-bold text-ink transition hover:bg-ink/5 disabled:opacity-60"
      >
        {enviando ? "Buscando sua grade…" : "Entrar com Nº USP"}
      </button>

      <p className="mt-4 text-xs leading-relaxed text-suave">
        Sua senha é usada só para buscar seus dados no Jupiter e não fica guardada.
      </p>
    </form>
  );
}
