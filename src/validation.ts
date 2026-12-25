import {
  AsYouType,
  getCountryCallingCode,
  getExampleNumber,
  parsePhoneNumberFromString,
  validatePhoneNumberLength,
  type CountryCode,
  type NumberType,
  type PhoneNumber,
} from "libphonenumber-js/max";
import examples from "libphonenumber-js/examples.mobile.json";

export interface PhoneNumberDetails {
  isValid: boolean;
  isPossible: boolean;
  type?: NumberType;
  country?: CountryCode;
  countryCallingCode?: string;
  nationalNumber?: string;
  e164?: string;
  international?: string;
  national?: string;
  uri?: string;
}

function resolvePhoneNumber(
  value: string,
  defaultCountry?: CountryCode
): PhoneNumber | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith("+")) {
    return parsePhoneNumberFromString(trimmed);
  }

  if (defaultCountry) {
    const withCountry = parsePhoneNumberFromString(trimmed, defaultCountry);
    if (withCountry?.isValid()) {
      return withCountry;
    }
    const withPlus = parsePhoneNumberFromString(`+${trimmed}`);
    if (withPlus?.isValid()) {
      return withPlus;
    }
    return withCountry ?? withPlus;
  }

  return parsePhoneNumberFromString(`+${trimmed}`);
}

function isMobileCompatible(parsed: PhoneNumber): boolean {
  const type = parsed.getType();
  return type === "MOBILE" || type === "FIXED_LINE_OR_MOBILE";
}

/**
 * Validates whether a phone number string is a valid international number.
 */
export function isValidPhoneNumber(
  value: string,
  defaultCountry?: CountryCode,
  mobileOnly = true
): boolean {
  if (!value) return false;
  const parsed = resolvePhoneNumber(value, defaultCountry);
  if (!parsed || !parsed.isValid()) return false;
  if (mobileOnly && !isMobileCompatible(parsed)) return false;
  return true;
}

/**
 * Parses a phone number string and returns validation state and formatted outputs.
 */
export function getPhoneNumberDetails(
  value: string,
  defaultCountry?: CountryCode,
  mobileOnly = true
): PhoneNumberDetails {
  if (!value) {
    return { isValid: false, isPossible: false };
  }

  const parsed = resolvePhoneNumber(value, defaultCountry);
  if (!parsed) {
    return { isValid: false, isPossible: false };
  }

  const valid =
    parsed.isValid() && (!mobileOnly || isMobileCompatible(parsed));

  return {
    isValid: valid,
    isPossible: parsed.isPossible(),
    type: parsed.getType(),
    country: parsed.country,
    countryCallingCode: parsed.countryCallingCode,
    nationalNumber: parsed.nationalNumber,
    e164: parsed.format("E.164"),
    international: parsed.formatInternational(),
    national: parsed.formatNational(),
    uri: parsed.getURI(),
  };
}

export type PhoneRegexFormat = "national" | "e164" | "flexible";

export interface CountryRegexOptions {
  format?: PhoneRegexFormat;
  strictMobile?: boolean;
}

/**
 * Returns a strict RegExp for a country's phone number based on its digit length and dial code.
 */
export function getCountryPhoneRegex(
  country: CountryCode,
  options: CountryRegexOptions = {}
): RegExp | null {
  const { format = "national", strictMobile = true } = options;
  const digitLen = getExampleNumber(country, examples)?.nationalNumber.length;
  if (!digitLen) return null;

  const dialCode = getCountryCallingCode(country);
  const nationalBody =
    strictMobile && country === "IN" && digitLen === 10
      ? "[6-9]\\d{9}"
      : `\\d{${digitLen}}`;

  if (format === "e164") {
    return new RegExp(`^\\+${dialCode}${nationalBody}$`);
  }
  if (format === "flexible") {
    return new RegExp(`^(?:\\+${dialCode}|${dialCode}|0)?${nationalBody}$`);
  }
  return new RegExp(`^${nationalBody}$`);
}

/**
 * Validates a phone number string strictly against the country's generated RegExp.
 */
export function validatePhoneWithRegex(
  value: string,
  country: CountryCode,
  options: CountryRegexOptions = {}
): boolean {
  const regex = getCountryPhoneRegex(country, options);
  if (!regex) return false;
  return regex.test(value.replace(/[\s()-]/g, ""));
}

/**
 * Trims national digits so they never exceed the country's maximum mobile/standard length.
 */
export function clampPhoneDigits(digits: string, country: CountryCode): string {
  let result = digits.replace(/\D/g, "");
  const exampleLen = getExampleNumber(country, examples)?.nationalNumber.length;

  while (result.length > 0) {
    const tooLong = validatePhoneNumberLength(result, country) === "TOO_LONG";
    const overExample = exampleLen !== undefined && result.length > exampleLen;

    if (!tooLong && !overExample) {
      break;
    }
    result = result.slice(0, -1);
  }
  return result;
}

/**
 * Formats a national phone number as the user types for a given country.
 */
export function formatNationalAsYouType(
  digits: string,
  country: CountryCode
): string {
  if (!digits) return "";
  const nationalFormatted = new AsYouType(country).input(digits);
  if (nationalFormatted !== digits) {
    return nationalFormatted;
  }

  const dialCode = getCountryCallingCode(country);
  const intlFormatted = new AsYouType().input(`+${dialCode}${digits}`);
  const prefix = `+${dialCode}`;
  if (intlFormatted.startsWith(prefix)) {
    return intlFormatted.slice(prefix.length).trimStart();
  }
  return nationalFormatted;
}
