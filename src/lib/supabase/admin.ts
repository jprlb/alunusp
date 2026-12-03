import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./config";

// Cliente com a chave secreta. Só roda no servidor e ignora as regras (RLS),
// então use apenas para gravar dados que o próprio servidor conferiu.
export function criarClienteAdmin() {
  const chave = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!chave) throw new Error("SUPABASE_SECRET_KEY não configurada");
  return createClient(supabaseUrl, chave, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
