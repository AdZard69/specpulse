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

export const TechIcon: React.FC<{ slug: string; size?: number }> = ({ slug, size = 20 }) => {
  const exportKey = SLUG_TO_EXPORT[slug.toLowerCase()];
  const icon = exportKey ? (simpleIcons as unknown as Record<string, SimpleIconShape | undefined>)[exportKey] : undefined;

  if (icon?.path) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={`#${icon.hex}`}
        aria-label={icon.title}
        style={{ flexShrink: 0 }}
      >
        <path d={icon.path} />
      </svg>
    );
  }

  // Crisp fallback vector icon for generic system blocks (middleware, controllers, queues)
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
