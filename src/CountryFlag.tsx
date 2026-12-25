import * as Flags from "country-flag-icons/react/3x2";

export interface CountryFlagProps {
  code: string;
  className?: string;
  title?: string;
}

const flagMap = Flags as Record<
  string,
  React.ComponentType<React.SVGAttributes<SVGElement>> | undefined
>;

/**
 * Renders a crisp 3:2 SVG flag icon for a 2-letter ISO country code without any CDN.
 */
export function CountryFlag({ code, className = "", title }: CountryFlagProps) {
  const upper = code.trim().toUpperCase();
  const FlagIcon = flagMap[upper];

  if (!FlagIcon) {
    return (
      <span className={`rpiv-flag-fallback ${className}`.trim()} title={title}>
        {upper}
      </span>
    );
  }

  return (
    <FlagIcon
      className={`rpiv-flag-svg ${className}`.trim()}
      aria-hidden="true"
    />
  );
}
