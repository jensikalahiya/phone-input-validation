import {
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from "libphonenumber-js";
import * as FlagSvgs from "country-flag-icons/string/3x2";

export interface CountryOption {
  code: CountryCode;
  isoLower: string;
  name: string;
  dialCode: string;
  flag: string;
}

const regionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

const svgMap = FlagSvgs as Record<string, string | undefined>;

/**
 * Returns the raw 3:2 SVG string for a 2-letter ISO country code (no CDN needed).
 */
export function getCountryFlagSvg(code: string): string | undefined {
  return svgMap[code.trim().toUpperCase()];
}

/**
 * Converts a 2-letter ISO country code to its Unicode flag emoji.
 */
export function getCountryFlag(code: string): string {
  const upper = code.trim().toUpperCase();
  if (upper.length !== 2) return "";
  return upper.replace(/./g, (char) =>
    String.fromCodePoint(127397 + char.charCodeAt(0))
  );
}

let cachedCountries: CountryOption[] | null = null;

/**
 * Returns all countries supported by libphonenumber-js, sorted alphabetically by name.
 */
export function getAllCountries(): CountryOption[] {
  if (cachedCountries) return cachedCountries;

  cachedCountries = getCountries()
    .map((code) => ({
      code,
      isoLower: code.toLowerCase(),
      name: regionNames?.of(code) ?? code,
      dialCode: getCountryCallingCode(code),
      flag: getCountryFlag(code),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return cachedCountries;
}

/**
 * Filters and orders country options based on preferred, only, and excluded lists.
 */
export function filterCountries(
  onlyCountries?: string[],
  excludeCountries?: string[],
  preferredCountries?: string[]
): CountryOption[] {
  let list = getAllCountries();

  if (onlyCountries && onlyCountries.length > 0) {
    const allowed = new Set(onlyCountries.map((c) => c.toLowerCase()));
    list = list.filter((c) => allowed.has(c.isoLower));
  }

  if (excludeCountries && excludeCountries.length > 0) {
    const excluded = new Set(excludeCountries.map((c) => c.toLowerCase()));
    list = list.filter((c) => !excluded.has(c.isoLower));
  }

  if (preferredCountries && preferredCountries.length > 0) {
    const preferredOrder = preferredCountries.map((c) => c.toLowerCase());
    const preferredSet = new Set(preferredOrder);
    const preferred: CountryOption[] = [];
    for (const iso of preferredOrder) {
      const match = list.find((c) => c.isoLower === iso);
      if (match) preferred.push(match);
    }
    const rest = list.filter((c) => !preferredSet.has(c.isoLower));
    return [...preferred, ...rest];
  }

  return list;
}
