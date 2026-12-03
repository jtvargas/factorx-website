import type { ImageMetadata } from 'astro';

/**
 * Every picture of the game in `src/assets/game`, by file name without its extension.
 * A picture that is not there yet is simply absent, so the build never breaks on it.
 */
const files = import.meta.glob<{ default: ImageMetadata }>('../assets/game/*.{jpg,jpeg,png,webp,avif}', {
  eager: true,
});

const pictures = new Map(
  Object.entries(files).map(([path, module]) => [path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.')), module.default]),
);

export function gameImage(name: string): ImageMetadata | undefined {
  return pictures.get(name);
}

export function hasGameImage(name: string): boolean {
  return pictures.has(name);
}

/**
 * A picture's size, read from a plain copy: reading the imported metadata itself marks its
 * original file as used, and Astro then ships the multi-megabyte original next to the resized ones.
 */
export function pictureSize(image: ImageMetadata): { width: number; height: number } {
  const { width, height } = (image as ImageMetadata & { clone?: ImageMetadata }).clone ?? image;
  return { width, height };
}
