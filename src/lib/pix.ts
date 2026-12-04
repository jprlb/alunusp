// Chave Pix aleatória do projeto, para doações. Não é segredo: é a chave que
// qualquer pessoa usa para mandar um Pix.
export const PIX_CHAVE = process.env.NEXT_PUBLIC_PIX_CHAVE ?? "150633f3-94d4-4381-b1d8-46bed36cb86c";

const campo = (id: string, valor: string) => `${id}${String(valor.length).padStart(2, "0")}${valor}`;

function crc16(texto: string) {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// "Pix copia e cola" (BR Code do Banco Central) sem valor fixo: quem doa escolhe.
export function pixCopiaECola(chave = PIX_CHAVE, nome = "ALUNUSP", cidade = "SAO PAULO") {
  const corpo =
    campo("00", "01") +
    campo("26", campo("00", "br.gov.bcb.pix") + campo("01", chave)) +
    campo("52", "0000") +
    campo("53", "986") +
    campo("58", "BR") +
    campo("59", nome.slice(0, 25)) +
    campo("60", cidade.slice(0, 15)) +
    campo("62", campo("05", "***")) +
    "6304";
  return corpo + crc16(corpo);
}
