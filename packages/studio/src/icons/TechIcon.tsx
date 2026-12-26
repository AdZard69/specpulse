import React from 'react';
import * as simpleIcons from 'simple-icons';

interface SimpleIconShape {
  path: string;
  hex: string;
  title: string;
}

const SLUG_TO_EXPORT: Record<string, string> = {
  postgresql: 'siPostgresql',
  redis: 'siRedis',
  nodedotjs: 'siNodedotjs',
  express: 'siExpress',
  prisma: 'siPrisma',
  react: 'siReact',
  socketdotio: 'siSocketdotio',
  docker: 'siDocker',
  cloudflare: 'siCloudflare',
  typescript: 'siTypescript',
  javascript: 'siJavascript',
  stripe: 'siStripe',
  rabbitmq: 'siRabbitmq',
  github: 'siGithub'
};

function isTooDark(hex: string): boolean {
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luma < 72;
}

export const TechIcon: React.FC<{ slug: string; size?: number }> = ({ slug, size = 20 }) => {
  const exportKey = SLUG_TO_EXPORT[slug.toLowerCase()];
  const icon = exportKey ? (simpleIcons as unknown as Record<string, SimpleIconShape | undefined>)[exportKey] : undefined;

  if (icon?.path) {
    const fill = isTooDark(icon.hex) ? 'var(--text)' : `#${icon.hex}`;
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={fill}
        aria-label={icon.title}
        style={{ flexShrink: 0 }}
      >
        <path d={icon.path} />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      style={{ color: 'var(--accent)', flexShrink: 0 }}
    >
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M8 9h8M8 13h5" />
    </svg>
  );
};
