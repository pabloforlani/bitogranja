import React, { useEffect, useState } from 'react';

interface PixelSpriteProps {
  src: string;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  fps?: number;
  scale?: number;
  className?: string;
  alt?: string;
  paused?: boolean;
}

/**
 * Renders a crisp horizontal pixel-art PNG spritesheet frame by frame using
 * background-position stepping with strict nearest-neighbor scaling.
 */
export const PixelSprite: React.FC<PixelSpriteProps> = ({
  src,
  frameWidth,
  frameHeight,
  frames,
  fps = 6,
  scale = 1,
  className = '',
  alt = '',
  paused = false,
}) => {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (paused || frames <= 1 || fps <= 0) return;
    const intervalMs = Math.max(40, Math.round(1000 / fps));
    const id = window.setInterval(() => {
      setFrame((prev) => (prev + 1) % frames);
    }, intervalMs);
    return () => clearInterval(id);
  }, [frames, fps, paused]);

  const width = frameWidth * scale;
  const height = frameHeight * scale;
  const sheetWidth = frameWidth * frames * scale;

  return (
    <div
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      className={`pixelated inline-block shrink-0 ${className}`}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        backgroundImage: `url(${src})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: `${sheetWidth}px ${height}px`,
        backgroundPosition: `-${frame * width}px 0px`,
      }}
    />
  );
};
