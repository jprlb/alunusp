export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import { FormularioUsername } from "./FormularioUsername";

export default async function BemVindo() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const { data: perfil } = await supabase
    .from("perfis")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();
  if (perfil?.username) redirect("/painel");

  // Sugestão a partir do email: jprlbarreto@usp.br -> jprlbarreto
  const sugestao = (user.email ?? "").split("@")[0].toLowerCase().replace(/[^a-z0-9_.]/g, "").slice(0, 20);

  return (
    <main className="mx-auto max-w-md px-4 py-10 sm:px-6">
      <span className="font-display text-2xl font-extrabold text-ink">alunusp</span>
      <h1 className="mt-10 font-display text-4xl font-bold text-ink">Escolha seu username</h1>
      <p className="mt-2 text-suave">
        Você só precisa fazer isso uma vez. Seu Nº USP e seu email não aparecem para outros alunos.
      </p>
      <FormularioUsername sugestao={sugestao} />
    </main>
  );
}
