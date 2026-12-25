import {
  AsYouType,
  getCountryCallingCode,
  getExampleNumber,
  parsePhoneNumberFromString,
  validatePhoneNumberLength,
  type CountryCode,
  type PhoneNumber,
} from "libphonenumber-js";
import examples from "libphonenumber-js/examples.mobile.json";

export interface PhoneNumberDetails {
  isValid: boolean;
  isPossible: boolean;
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

/**
 * Validates whether a phone number string is a valid international number.
 */
export function isValidPhoneNumber(
  value: string,
  defaultCountry?: CountryCode
): boolean {
  if (!value) return false;
  return resolvePhoneNumber(value, defaultCountry)?.isValid() ?? false;
}

/**
 * Parses a phone number string and returns validation state and formatted outputs.
 */
export function getPhoneNumberDetails(
  value: string,
  defaultCountry?: CountryCode
): PhoneNumberDetails {
  if (!value) {
    return { isValid: false, isPossible: false };
  }

  const parsed = resolvePhoneNumber(value, defaultCountry);
  if (!parsed) {
    return { isValid: false, isPossible: false };
  }

  return {
    isValid: parsed.isValid(),
    isPossible: parsed.isPossible(),
    country: parsed.country,
    countryCallingCode: parsed.countryCallingCode,
    nationalNumber: parsed.nationalNumber,
    e164: parsed.format("E.164"),
    international: parsed.formatInternational(),
    national: parsed.formatNational(),
    uri: parsed.getURI(),
  };
}

/**
 * Trims national digits so they never exceed the country's maximum valid length.
 */
export function clampPhoneDigits(digits: string, country: CountryCode): string {
  let result = digits.replace(/\D/g, "");
  const exampleLen = getExampleNumber(country, examples)?.nationalNumber.length;

  while (result.length > 0) {
    const tooLong = validatePhoneNumberLength(result, country) === "TOO_LONG";
    const overExampleAndInvalid =
      exampleLen !== undefined &&
      result.length > exampleLen &&
      !(parsePhoneNumberFromString(result, country)?.isValid() ?? false);

    if (!tooLong && !overExampleAndInvalid) {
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
