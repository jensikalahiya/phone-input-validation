"use client";

export {
  ValidatedPhoneInput,
  type ValidatedPhoneInputProps,
  type CountryData,
} from "./ValidatedPhoneInput";
export {
  usePhoneValidation,
  type UsePhoneValidationResult,
} from "./usePhoneValidation";
export {
  CountryFlag,
  type CountryFlagProps,
} from "./CountryFlag";
export {
  isValidPhoneNumber,
  getPhoneNumberDetails,
  formatNationalAsYouType,
  clampPhoneDigits,
  getCountryPhoneRegex,
  validatePhoneWithRegex,
  type PhoneNumberDetails,
  type PhoneRegexFormat,
  type CountryRegexOptions,
} from "./validation";
export {
  getAllCountries,
  getCountryFlag,
  getCountryFlagSvg,
  filterCountries,
  type CountryOption,
} from "./countries";
export { ValidatedPhoneInput as default } from "./ValidatedPhoneInput";
