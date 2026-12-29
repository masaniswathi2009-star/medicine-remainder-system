import {
  Droplets,
  FlaskConical,
  Pill,
  Syringe,
  Wind,
  CircleDot,
} from 'lucide-react';
import { MEDICINE_COLOR_MAP, MedicineColor, MedicineForm } from '../types';

interface MedicineIconProps {
  form: MedicineForm;
  color: MedicineColor;
  size?: 'sm' | 'md' | 'lg';
}

export function MedicineIcon({ form, color, size = 'md' }: MedicineIconProps) {
  const palette = MEDICINE_COLOR_MAP[color];
  const boxClass =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
        ? 'h-12 w-12 rounded-xl'
        : 'h-10 w-10 rounded-lg';
  const iconClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';

  const renderGlyph = () => {
    switch (form) {
      case 'capsule':
        return <Pill className={`${iconClass} -rotate-45`} strokeWidth={1.8} />;
      case 'liquid':
        return <FlaskConical className={iconClass} strokeWidth={1.8} />;
      case 'drops':
        return <Droplets className={iconClass} strokeWidth={1.8} />;
      case 'inhaler':
        return <Wind className={iconClass} strokeWidth={1.8} />;
      case 'injection':
        return <Syringe className={iconClass} strokeWidth={1.8} />;
      case 'tablet':
      default:
        return <CircleDot className={iconClass} strokeWidth={1.8} />;
    }
  };

  return (
    <div
      className={`${boxClass} ${palette.bg} ${palette.fg} flex shrink-0 items-center justify-center`}
      aria-hidden="true"
    >
      {renderGlyph()}
    </div>
  );
}
