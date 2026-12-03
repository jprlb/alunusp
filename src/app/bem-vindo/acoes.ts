"use server";

import { redirect } from "next/navigation";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

export type EstadoUsername = { erro: string | null };

const FORMATO = /^[a-z0-9_.]{3,20}$/;
const RESERVADOS = ["admin", "alunusp", "usp", "moderador", "suporte"];

export async function salvarUsername(
  _anterior: EstadoUsername,
  dados: FormData,
): Promise<EstadoUsername> {
  const username = String(dados.get("username") ?? "").trim().toLowerCase().replace(/^@/, "");

  if (!FORMATO.test(username)) {
    return { erro: "Use de 3 a 20 caracteres: letras minúsculas, números, ponto ou _." };
  }
  if (RESERVADOS.includes(username)) {
    return { erro: "Esse username é reservado. Escolha outro." };
  }

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const { error } = await criarClienteAdmin()
    .from("perfis")
    .upsert({ id: user.id, username }, { onConflict: "id" });

  if (error) {
    if (error.code === "23505") return { erro: "Esse username já está em uso. Escolha outro." };
    console.error("[username]", error.code, error.message);
    return { erro: `Não foi possível salvar agora. (${error.code} · ${error.message})` };
  }

  redirect("/painel");
}
