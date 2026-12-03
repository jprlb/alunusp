import type { Metadata } from "next";
import { Atkinson_Hyperlegible, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const corpo = Atkinson_Hyperlegible({
  variable: "--font-corpo",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const titulo = Bricolage_Grotesque({
  variable: "--font-titulo",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

export const metadata: Metadata = {
  title: "alunusp",
  description:
    "Grade, faltas, notas e provas antigas num lugar só. Feito por alunos da USP, para alunos da USP.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={`${corpo.variable} ${titulo.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
