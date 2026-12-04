import { redirect } from "next/navigation";
import { MenuApp } from "@/components/MenuApp";
import { Rodape } from "@/components/Rodape";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { criarClienteServidor } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  if (!supabaseConfigurado) redirect("/");
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const { data: perfil } = await supabase.from("perfis").select("username").eq("id", user.id).maybeSingle();
  if (!perfil?.username) redirect("/bem-vindo");

  return (
    <>
      <MenuApp username={perfil.username} />
      {children}
      <Rodape />
    </>
  );
}
