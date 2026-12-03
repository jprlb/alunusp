// Valores públicos do projeto Supabase do alunusp. A chave "publishable" foi feita
// para ficar no navegador; a proteção dos dados vem das regras (RLS) do banco.
// Dá para sobrescrever com variáveis de ambiente (veja .env.example).
export const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://lwwwygmoqmpohsaptrxs.supabase.co";
export const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_3HE9jxuCMSGbm8-vSdaoyA_rSDCLs_Z";
export const supabaseConfigurado = Boolean(supabaseUrl && supabaseAnonKey);

export const DOMINIO_PERMITIDO = "@usp.br";

export function emailUspValido(email: string) {
  return email.trim().toLowerCase().endsWith(DOMINIO_PERMITIDO);
}
