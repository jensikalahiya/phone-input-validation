"use client";

export {
  ValidatedPhoneInput,
  type ValidatedPhoneInputProps,
  type CountryData,
} from "./ValidatedPhoneInput";
export {
  CountryFlag,
  type CountryFlagProps,
} from "./CountryFlag";
export {
  isValidPhoneNumber,
  getPhoneNumberDetails,
  formatNationalAsYouType,
  clampPhoneDigits,
  type PhoneNumberDetails,
} from "./validation";
export {
  getAllCountries,
  getCountryFlag,
  getCountryFlagSvg,
  filterCountries,
  type CountryOption,
} from "./countries";
export { ValidatedPhoneInput as default } from "./ValidatedPhoneInput";
