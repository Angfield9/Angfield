import { Building2, Camera, Compass, Crosshair, Globe, HardHat, Layers, Map, MapPin, Mountain, Ruler, Satellite, Waves, type LucideIcon } from "lucide-react";

export const SERVICE_ICONS: Record<string, { label: string; Icon: LucideIcon }> = {
  crosshair: { label: "Survey target", Icon: Crosshair },   compass: { label: "Compass", Icon: Compass }, map: { label: "Map", Icon: Map }, "map-pin": { label: "Map pin", Icon: MapPin }, ruler: { label: "Ruler", Icon: Ruler },
  layers: { label: "Layers", Icon: Layers }, camera: { label: "Camera", Icon: Camera }, satellite: { label: "Satellite", Icon: Satellite }, waves: { label: "Water", Icon: Waves },
  mountain: { label: "Land", Icon: Mountain }, building: { label: "Building", Icon: Building2 }, "hard-hat": { label: "Construction", Icon: HardHat }, globe: { label: "Globe", Icon: Globe },
};

export function ServiceIcon({ name, size = 30 }: { name: string; size?: number }) {
  const { Icon } = SERVICE_ICONS[name] || SERVICE_ICONS.crosshair;
  return <Icon aria-hidden="true" size={size} />;
}
