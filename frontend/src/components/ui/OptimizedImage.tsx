"use client";

import Image from "next/image";

const OPTIMIZED_HOSTS = ["images.unsplash.com", "picsum.photos", "localhost", "127.0.0.1"];

function isOptimizedHost(src: string): boolean {
  try {
    const u = new URL(src);
    return OPTIMIZED_HOSTS.includes(u.hostname);
  } catch {
    return false;
  }
}

type OptimizedImageProps = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  sizes?: string;
  className?: string;
  fill?: boolean;
  priority?: boolean;
};

export function OptimizedImage({
  src,
  alt,
  width = 400,
  height = 300,
  sizes,
  className = "",
  fill,
  priority = false,
}: OptimizedImageProps) {
  if (isOptimizedHost(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        {...(fill ? { fill: true as const } : { width, height })}
        sizes={sizes ?? "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"}
        className={className}
        unoptimized={!src.includes("images.unsplash.com") && !src.includes("picsum.photos")}
        loading={priority ? "eager" : "lazy"}
        priority={priority}
      />
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={className || "h-full w-full object-cover"}
    />
  );
}
