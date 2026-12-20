import { AlertTriangle, Droplets, Lightbulb, Trash2 } from 'lucide-react';

export function CategoryIcon({ categoryId, className = 'w-5 h-5' }) {
  switch (categoryId) {
    case 'road_damage':
      return <AlertTriangle className={className} />;
    case 'garbage':
      return <Trash2 className={className} />;
    case 'water_leakage':
      return <Droplets className={className} />;
    case 'streetlight':
      return <Lightbulb className={className} />;
    default:
      return <AlertTriangle className={className} />;
  }
}
