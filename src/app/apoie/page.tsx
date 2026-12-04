import QRCode from "qrcode";
import { PaginaTexto } from "@/components/PaginaTexto";
import { PIX_CHAVE, pixCopiaECola } from "@/lib/pix";
import { CopiarPix } from "./CopiarPix";

export const metadata = { title: "Apoie · alunusp" };

export default async function Apoie() {
  const codigo = pixCopiaECola();
  const svg = await QRCode.toString(codigo, { type: "svg", margin: 1, color: { dark: "#1b2a6b", light: "#ffffff" } });

  return (
    <PaginaTexto titulo="Apoie o alunusp">
      <p>
        O alunusp é gratuito e vai continuar assim. Se ele te ajudou, um Pix de qualquer valor ajuda
        a pagar o domínio e os servidores quando o site crescer.
      </p>
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-grid bg-white p-6 sm:flex-row sm:items-start">
        <div
          role="img"
          aria-label="QR code do Pix"
          className="w-48 shrink-0"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <div className="min-w-0 space-y-3 text-center sm:text-left">
          <p className="text-sm text-suave">Chave Pix aleatória</p>
          <p className="break-all font-mono text-base">{PIX_CHAVE}</p>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <CopiarPix texto={PIX_CHAVE} rotulo="Copiar chave" />
            <CopiarPix texto={codigo} rotulo="Copiar Pix copia e cola" />
          </div>
        </div>
      </div>
      <p className="text-sm text-suave">Obrigado! Quem doa entra na página de agradecimentos, se quiser.</p>
    </PaginaTexto>
  );
}
