'use client';

import React, { useState } from 'react';
import Image, { ImageProps } from 'next/image';
import { ImageIcon } from 'lucide-react';

export interface ImageWithFallbackProps extends Omit<ImageProps, 'onError' | 'src'> {
  src?: string | null;
}

function ImageWithFallback({ src, alt, className, ...props }: ImageWithFallbackProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div className="flex items-center justify-center w-full h-full min-h-[100px] bg-glass-subtle">
        <ImageIcon className="w-8 h-8 text-text-muted/40" />
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      className={className}
      onError={() => setHasError(true)}
      {...props}
    />
  );
}

export { ImageWithFallback };
