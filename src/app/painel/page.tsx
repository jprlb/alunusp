export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import { supabaseConfigurado } from "@/lib/supabase/config";

export default async function Painel() {
  if (!supabaseConfigurado) redirect("/");
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <span className="font-display text-2xl font-extrabold text-ink">alunusp</span>
        <form action="/auth/sair" method="post">
          <button className="text-sm text-ink underline underline-offset-4">Sair</button>
        </form>
      </div>
      <h1 className="mt-10 font-display text-4xl font-bold text-ink">Olá!</h1>
      <p className="mt-2 text-suave">Você entrou como {user.email}.</p>
      <section className="mt-8 rounded-2xl border border-dashed border-ink/40 bg-white p-6">
        <h2 className="font-display text-xl font-bold text-ink">Sua grade ainda está vazia</h2>
        <p className="mt-2 text-suave">
          Em breve suas matérias do Jupiter vão aparecer aqui automaticamente.
        </p>
      </section>
    </main>
  );
}
