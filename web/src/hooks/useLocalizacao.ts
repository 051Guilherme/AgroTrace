import { useCallback, useState } from 'react';
import { Localizacao } from '../types';

export function useLocalizacao() {
  const [posicao, setPosicao] = useState<(Localizacao & { precisao: number }) | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const capturar = useCallback(() => {
    if (!navigator.geolocation) {
      setErro('Este aparelho não informa a localização.');
      return;
    }
    setErro(null);
    setBuscando(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosicao({ latitude: coords.latitude, longitude: coords.longitude, precisao: Math.round(coords.accuracy) });
        setBuscando(false);
      },
      (falha) => {
        setErro(
          falha.code === falha.PERMISSION_DENIED
            ? 'A localização está bloqueada. Libere nas permissões do navegador.'
            : 'Não foi possível obter a localização. Tente de novo em um lugar aberto.',
        );
        setBuscando(false);
      },
      { enableHighAccuracy: true, timeout: 20000 },
    );
  }, []);

  return { posicao, buscando, erro, capturar };
}
