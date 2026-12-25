import { useCallback, useMemo, useState } from "react";
import type { CountryCode } from "libphonenumber-js";
import type { CountryData, ValidatedPhoneInputProps } from "./ValidatedPhoneInput";
import {
  getPhoneNumberDetails,
  isValidPhoneNumber,
  type PhoneNumberDetails,
} from "./validation";

export interface UsePhoneValidationResult {
  value: string;
  country: string;
  countryData: CountryData | null;
  isValid: boolean;
  details: PhoneNumberDetails;
  setValue: (value: string) => void;
  setCountry: (country: string) => void;
  reset: () => void;
  inputProps: Pick<ValidatedPhoneInputProps, "country" | "value" | "onChange">;
}

/**
 * React hook for managing phone input state, validation, and parsed details.
 */
export function usePhoneValidation(
  initialCountry = "us",
  initialValue = ""
): UsePhoneValidationResult {
  const [country, setCountry] = useState(initialCountry.toLowerCase());
  const [value, setValue] = useState(initialValue);
  const [countryData, setCountryData] = useState<CountryData | null>(null);

  const upperCountry = country.toUpperCase() as CountryCode;

  const isValid = useMemo(
    () => (value ? isValidPhoneNumber(value, upperCountry) : false),
    [value, upperCountry]
  );

  const details = useMemo(
    () => getPhoneNumberDetails(value, upperCountry),
    [value, upperCountry]
  );

  const handleChange = useCallback(
    (
      nextValue: string,
      nextCountry: CountryData,
      _nextValid: boolean
    ) => {
      setValue(nextValue);
      setCountryData(nextCountry);
      if (nextCountry.countryCode) {
        setCountry(nextCountry.countryCode);
      }
    },
    []
  );

  const reset = useCallback(() => {
    setCountry(initialCountry.toLowerCase());
    setValue(initialValue);
    setCountryData(null);
  }, [initialCountry, initialValue]);

  const inputProps = useMemo(
    () => ({
      country,
      value,
      onChange: handleChange,
    }),
    [country, value, handleChange]
  );

  return {
    value,
    country,
    countryData,
    isValid,
    details,
    setValue,
    setCountry,
    reset,
    inputProps,
  };
}
