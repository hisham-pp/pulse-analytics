"use client";

import { useMemo } from "react";

export interface AnimatedTextProps {
  value: string;
  className?: string;
  fallback?: React.ReactNode;
}

/**
 * Component that animates text changes character-by-character.
 * Each character scrolls down like in NumberFlow's rolling animation.
 *
 * @example
 * <AnimatedText value="United States" /> // Each letter animates
 * <AnimatedText value="Connected" /> // Smooth character transitions
 */
export function AnimatedText({
  value,
  className = "",
  fallback = "—",
}: AnimatedTextProps) {
  const characters = useMemo(() => {
    return (value || "").split("");
  }, [value]);

  if (!value) {
    return <span className={className}>{fallback}</span>;
  }

  return (
    <span className={className}>
      {characters.map((char, index) => (
        <AnimatedCharacter key={`${char}-${index}`} char={char} />
      ))}
    </span>
  );
}

/**
 * Individual animated character that scrolls down
 */
function AnimatedCharacter({ char }: { char: string }) {
  return (
    <span
      className="inline-block animate-roll"
      style={{
        animation: `roll 0.5s ease-out forwards`,
        animationDelay: `${0 * 0.05}s`,
      }}
    >
      {char}
    </span>
  );
}
