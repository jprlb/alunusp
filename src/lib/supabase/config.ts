export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const supabaseConfigurado = Boolean(supabaseUrl && supabaseAnonKey);

export const DOMINIO_PERMITIDO = "@usp.br";

export function emailUspValido(email: string) {
  return email.trim().toLowerCase().endsWith(DOMINIO_PERMITIDO);
}
