interface K3LogoProps {
  size?: number;
  className?: string;
}

/**
 * Official-style Indonesian K3 (Keselamatan dan Kesehatan Kerja) emblem:
 * Green cross centered inside an 11-tooth green gear on a clean white circle.
 */
export function K3Logo({ size = 40, className = '' }: K3LogoProps) {
  const teeth = 11;
  const cx = 50;
  const cy = 50;
  const outerR = 45;
  const rootR = 37;
  const innerCircleR = 29;

  const pathParts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const baseAngle = (i * 2 * Math.PI) / teeth - Math.PI / 2;
    const step = (2 * Math.PI) / teeth;

    const a1 = baseAngle - step * 0.28;
    const a2 = baseAngle - step * 0.16;
    const a3 = baseAngle + step * 0.16;
    const a4 = baseAngle + step * 0.28;

    const p1x = cx + rootR * Math.cos(a1);
    const p1y = cy + rootR * Math.sin(a1);
    const p2x = cx + outerR * Math.cos(a2);
    const p2y = cy + outerR * Math.sin(a2);
    const p3x = cx + outerR * Math.cos(a3);
    const p3y = cy + outerR * Math.sin(a3);
    const p4x = cx + rootR * Math.cos(a4);
    const p4y = cy + rootR * Math.sin(a4);

    if (i === 0) {
      pathParts.push(`M ${p1x.toFixed(2)} ${p1y.toFixed(2)}`);
    } else {
      pathParts.push(`L ${p1x.toFixed(2)} ${p1y.toFixed(2)}`);
    }
    pathParts.push(`L ${p2x.toFixed(2)} ${p2y.toFixed(2)}`);
    pathParts.push(`L ${p3x.toFixed(2)} ${p3y.toFixed(2)}`);
    pathParts.push(`L ${p4x.toFixed(2)} ${p4y.toFixed(2)}`);
  }
  pathParts.push('Z');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Logo K3 Keselamatan dan Kesehatan Kerja"
      className={className}
    >
      <circle cx="50" cy="50" r="49" fill="#FFFFFF" />
      <path d={pathParts.join(' ')} fill="#0E8A4F" />
      <circle cx="50" cy="50" r={innerCircleR} fill="#FFFFFF" />
      {/* Green Safety Cross */}
      <rect x="40" y="27" width="20" height="46" rx="2" fill="#0E8A4F" />
      <rect x="27" y="40" width="46" height="20" rx="2" fill="#0E8A4F" />
    </svg>
  );
}
