import { NextResponse, type NextRequest } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/server";
import { emailUspValido } from "@/lib/supabase/config";

// Volta do login com Google: abre a sessão e confere se a conta é @usp.br.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const codigo = searchParams.get("code");
  if (!codigo) return NextResponse.redirect(`${origin}/?erro=login`);

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.exchangeCodeForSession(codigo);
  if (error || !data.user) return NextResponse.redirect(`${origin}/?erro=login`);

  if (!emailUspValido(data.user.email ?? "")) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/?erro=email-nao-usp`);
  }

  return NextResponse.redirect(`${origin}/painel`);
}
