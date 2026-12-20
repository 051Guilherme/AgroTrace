import QRCode from 'qrcode';
import { env } from '../config/env';

export function montarLinkPublico(tokenPublico: string) {
  return new URL(`/l/${tokenPublico}`, env.WEB_URL).href;
}

export function gerarQrCode(texto: string) {
  return QRCode.toDataURL(texto, { errorCorrectionLevel: 'M', margin: 2, width: 512 });
}
