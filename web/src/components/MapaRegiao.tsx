import { Browser } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Circle, MapContainer, TileLayer, ZoomControl } from 'react-leaflet';
import { Localizacao } from '../types';

export function MapaRegiao({ latitude, longitude }: Localizacao) {
  return (
    <div className="relative isolate mt-3 overflow-hidden rounded-2xl border border-borda">
      <MapContainer
        center={[latitude, longitude]}
        zoom={13}
        maxZoom={15}
        zoomControl={false}
        scrollWheelZoom={false}
        dragging={!Browser.mobile}
        className="h-64"
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <ZoomControl position="topright" zoomInTitle="Aproximar" zoomOutTitle="Afastar" />
        <Circle center={[latitude, longitude]} radius={1000} pathOptions={{ color: '#1e6a42', weight: 2 }} />
      </MapContainer>
      <p className="absolute left-3 top-3 z-[1000] rounded-lg bg-white px-2.5 py-1 text-sm font-semibold text-verde">
        Região aproximada · cerca de 1 km
      </p>
    </div>
  );
}
