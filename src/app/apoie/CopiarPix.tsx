"use client";

import { useState } from "react";

export function CopiarPix({ texto, rotulo }: { texto: string; rotulo: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2500);
        } catch {
          setCopiado(false);
        }
      }}
      className="rounded-lg bg-ink px-4 py-2.5 font-bold text-white hover:bg-[#14205a]"
    >
      {copiado ? "Copiado!" : rotulo}
    </button>
  );
}
