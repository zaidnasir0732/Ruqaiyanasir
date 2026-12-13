import { useState } from 'react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
}

export function ImageWithFallback({ src, alt, className = '' }: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-dark-surface-container via-dark-surface-container-high to-dark-surface-variant border border-dark-outline-variant p-6 text-center ${className}`}
      >
        <span className="material-symbols-outlined text-dark-primary text-3xl" aria-hidden="true">
          restaurant
        </span>
        <span className="font-headline text-title-md text-dark-on-surface line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
