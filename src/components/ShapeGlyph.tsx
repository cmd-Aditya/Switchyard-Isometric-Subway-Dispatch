import { ShapeKind } from '../game/types';

interface Props {
  shape: ShapeKind;
  color: string;
  size?: number;
  stroke?: string;
  strokeWidth?: number;
}

export function ShapeGlyph({ shape, color, size = 10, stroke = 'none', strokeWidth = 0 }: Props) {
  const r = size / 2;
  switch (shape) {
    case 'circle':
      return <circle cx={0} cy={0} r={r * 0.9} fill={color} stroke={stroke} strokeWidth={strokeWidth} />;
    case 'square':
      return <rect x={-r * 0.78} y={-r * 0.78} width={r * 1.56} height={r * 1.56} rx={1.2} fill={color} stroke={stroke} strokeWidth={strokeWidth} />;
    case 'triangle':
      return <polygon points={`0,${-r} ${r * 0.95},${r * 0.78} ${-r * 0.95},${r * 0.78}`} fill={color} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
    case 'diamond':
      return <polygon points={`0,${-r} ${r},0 0,${r} ${-r},0`} fill={color} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
    case 'star': {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI / 5) * i - Math.PI / 2;
        const rad = i % 2 === 0 ? r : r * 0.44;
        pts.push(`${(Math.cos(ang) * rad).toFixed(2)},${(Math.sin(ang) * rad).toFixed(2)}`);
      }
      return <polygon points={pts.join(' ')} fill={color} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
    }
    case 'hexagon': {
      const pts: string[] = [];
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i + Math.PI / 6;
        pts.push(`${(Math.cos(ang) * r * 0.92).toFixed(2)},${(Math.sin(ang) * r * 0.92).toFixed(2)}`);
      }
      return <polygon points={pts.join(' ')} fill={color} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
    }
  }
}
