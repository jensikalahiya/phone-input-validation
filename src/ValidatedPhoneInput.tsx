import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEventHandler,
  type InputHTMLAttributes,
} from "react";
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import { filterCountries, type CountryOption } from "./countries";
import { CountryFlag } from "./CountryFlag";
import {
  clampPhoneDigits,
  formatNationalAsYouType,
  isValidPhoneNumber,
} from "./validation";

export interface CountryData {
  name: string;
  countryCode: string;
  dialCode: string;
  flag: string;
}

export interface ValidatedPhoneInputProps {
  /** Controlled phone value (digits with dial code, e.g. "12015550123", or E.164 "+12015550123"). */
  value?: string;
  /** Uncontrolled initial phone value. */
  defaultValue?: string;
  /** Default ISO 3166-1 alpha-2 country code (case-insensitive, e.g. "us", "in"). */
  country?: string;
  /** ISO country codes to pin at the top of the dropdown. */
  preferredCountries?: string[];
  /** Restrict dropdown to only these ISO country codes. */
  onlyCountries?: string[];
  /** Exclude these ISO country codes from the dropdown. */
  excludeCountries?: string[];
  /** Show flag icon in the country selector button (default: true). */
  showFlag?: boolean;
  /** Show flag icons inside the country dropdown list (default: true). */
  showDropdownFlags?: boolean;
  /** Show dial code (e.g. "+91") in the selector button (default: true). */
  showDialCode?: boolean;
  /** Lock to the selected country and disable opening the country dropdown (default: false). */
  disableDropdown?: boolean;
  /** Apply built-in valid/invalid border styling classes (default: true). */
  showValidationState?: boolean;
  /** Show search input inside the country dropdown (default: true). */
  enableSearch?: boolean;
  /** Placeholder for the country search input. */
  searchPlaceholder?: string;
  /** Text shown when no countries match the search query. */
  emptySearchText?: string;
  /** Placeholder for the phone input field. */
  placeholder?: string;
  /** Disable the component. */
  disabled?: boolean;
  /** Make the phone input read-only. */
  readOnly?: boolean;
  /** Mark the phone input as required. */
  required?: boolean;
  /** Auto-focus the phone input on mount. */
  autoFocus?: boolean;
  /** Format national number as the user types (default: true). */
  autoFormat?: boolean;
  /** Prevent typing beyond the country's maximum valid phone length (default: true). */
  enforceMaxLength?: boolean;
  /** Restrict validation to mobile numbers (MOBILE / FIXED_LINE_OR_MOBILE) (default: true). */
  mobileOnly?: boolean;
  /** Input name attribute. */
  name?: string;
  /** Input id attribute. */
  id?: string;
  /** Container class name. */
  className?: string;
  /** Country selector button class name. */
  buttonClassName?: string;
  /** Input element class name. */
  inputClassName?: string;
  /** Dropdown menu class name. */
  dropdownClassName?: string;
  /** Extra props forwarded to the underlying `<input>` element. */
  inputProps?: Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "value" | "defaultValue" | "onChange" | "disabled" | "type"
  >;
  /** Called on phone number or country change with `(value, country, isValid, event, formattedValue)`. */
  onChange?: (
    value: string,
    country: CountryData,
    isValid: boolean,
    event: ChangeEvent<HTMLInputElement> | null,
    formattedValue: string
  ) => void;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
}

function toCountryData(option: CountryOption): CountryData {
  return {
    name: option.name,
    countryCode: option.isoLower,
    dialCode: option.dialCode,
    flag: option.flag,
  };
}

function extractNationalDigits(rawValue: string, dialCode: string): string {
  const digits = rawValue.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith(dialCode)) {
    return digits.slice(dialCode.length);
  }
  return digits;
}

/**
 * Custom React phone input component with country selector and `libphonenumber-js` validation.
 */
export function ValidatedPhoneInput({
  value,
  defaultValue = "",
  country = "us",
  preferredCountries,
  onlyCountries,
  excludeCountries,
  showFlag = true,
  showDropdownFlags = true,
  showDialCode = true,
  disableDropdown = false,
  showValidationState = true,
  enableSearch = true,
  searchPlaceholder = "Search country or code...",
  emptySearchText = "No countries found",
  placeholder = "Enter phone number",
  disabled = false,
  readOnly = false,
  required = false,
  autoFocus = false,
  autoFormat = true,
  enforceMaxLength = true,
  mobileOnly = true,
  name,
  id,
  className = "",
  buttonClassName = "",
  inputClassName = "",
  dropdownClassName = "",
  inputProps,
  onChange,
  onBlur,
  onFocus,
}: ValidatedPhoneInputProps) {
  const countries = useMemo(
    () => filterCountries(onlyCountries, excludeCountries, preferredCountries),
    [onlyCountries, excludeCountries, preferredCountries]
  );

  const findCountry = (iso: string): CountryOption => {
    const lower = iso.toLowerCase();
    return (
      countries.find((c) => c.isoLower === lower) ??
      countries[0] ?? {
        code: "US" as CountryCode,
        isoLower: "us",
        name: "United States",
        dialCode: "1",
        flag: "🇺🇸",
      }
    );
  };

  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(() =>
    findCountry(country)
  );
  const [internalValue, setInternalValue] = useState<string>(defaultValue);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isControlled = value !== undefined;
  const activeValue = isControlled ? value : internalValue;
  const isDropdownLocked = disabled || disableDropdown || countries.length <= 1;

  useEffect(() => {
    setSelectedCountry(findCountry(country));
  }, [country, countries]);

  useEffect(() => {
    if (isDropdownLocked && isOpen) {
      setIsOpen(false);
    }
  }, [isDropdownLocked, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && enableSearch) {
      searchInputRef.current?.focus();
    }
    if (!isOpen) {
      setSearch("");
    }
  }, [isOpen, enableSearch]);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.isoLower.includes(q) ||
        `+${c.dialCode}`.includes(q) ||
        c.dialCode.includes(q)
    );
  }, [countries, search]);

  const nationalDigits = extractNationalDigits(
    activeValue,
    selectedCountry.dialCode
  );
  const displayValue = autoFormat
    ? formatNationalAsYouType(nationalDigits, selectedCountry.code)
    : nationalDigits;

  const hasDigits = nationalDigits.length > 0;
  const isValid = hasDigits
    ? isValidPhoneNumber(activeValue, selectedCountry.code, mobileOnly)
    : true;

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    let nextCountry = selectedCountry;
    let nextDigits = raw.replace(/\D/g, "");

    if (
      autoFormat &&
      raw.length < displayValue.length &&
      nextDigits === nationalDigits &&
      nextDigits.length > 0
    ) {
      nextDigits = nextDigits.slice(0, -1);
    }

    if (!disableDropdown && raw.trim().startsWith("+")) {
      const parsed = parsePhoneNumberFromString(raw.trim());
      if (parsed?.country) {
        const matched = countries.find((c) => c.code === parsed.country);
        if (matched) {
          nextCountry = matched;
          setSelectedCountry(matched);
          nextDigits = parsed.nationalNumber;
        }
      }
    }

    if (enforceMaxLength) {
      nextDigits = clampPhoneDigits(nextDigits, nextCountry.code);
    }

    const combinedValue = nextDigits ? `${nextCountry.dialCode}${nextDigits}` : "";
    const formatted = nextDigits
      ? `+${nextCountry.dialCode} ${formatNationalAsYouType(
          nextDigits,
          nextCountry.code
        )}`
      : "";
    const valid = combinedValue
      ? isValidPhoneNumber(combinedValue, nextCountry.code, mobileOnly)
      : false;

    if (!isControlled) {
      setInternalValue(combinedValue);
    }
    onChange?.(
      combinedValue,
      toCountryData(nextCountry),
      valid,
      event,
      formatted
    );
  };

  const handleSelectCountry = (option: CountryOption) => {
    setSelectedCountry(option);
    setIsOpen(false);

    const nextDigits = enforceMaxLength
      ? clampPhoneDigits(nationalDigits, option.code)
      : nationalDigits;
    const combinedValue = nextDigits
      ? `${option.dialCode}${nextDigits}`
      : "";
    const formatted = nextDigits
      ? `+${option.dialCode} ${formatNationalAsYouType(
          nextDigits,
          option.code
        )}`
      : "";
    const valid = combinedValue
      ? isValidPhoneNumber(combinedValue, option.code, mobileOnly)
      : false;

    if (!isControlled) {
      setInternalValue(combinedValue);
    }
    onChange?.(combinedValue, toCountryData(option), valid, null, formatted);
  };

  const stateClass =
    showValidationState && hasDigits
      ? isValid
        ? "rpiv-valid"
        : "rpiv-invalid"
      : "";

  const showSelectorButton = showFlag || showDialCode || !isDropdownLocked;

  return (
    <div
      ref={containerRef}
      className={`rpiv-container ${stateClass} ${
        disabled ? "rpiv-disabled" : ""
      } ${className}`.trim()}
    >
      <div className="rpiv-control">
        {showSelectorButton && (
          <button
            type="button"
            className={`rpiv-country-btn ${
              isDropdownLocked ? "rpiv-locked" : ""
            } ${buttonClassName}`.trim()}
            disabled={disabled || isDropdownLocked}
            aria-haspopup={isDropdownLocked ? undefined : "listbox"}
            aria-expanded={isDropdownLocked ? undefined : isOpen}
            aria-label={`Selected country: ${selectedCountry.name} (+${selectedCountry.dialCode})`}
            onClick={() => {
              if (!isDropdownLocked) setIsOpen((prev) => !prev);
            }}
          >
            {showFlag && (
              <span className="rpiv-flag" aria-hidden="true">
                <CountryFlag code={selectedCountry.code} />
              </span>
            )}
            {showDialCode ? (
              <span className="rpiv-dial-code">+{selectedCountry.dialCode}</span>
            ) : !showFlag ? (
              <span className="rpiv-dial-code">{selectedCountry.code}</span>
            ) : null}
            {!isDropdownLocked && (
              <span className="rpiv-arrow" aria-hidden="true">
                ▾
              </span>
            )}
          </button>
        )}

        <input
          {...inputProps}
          id={id ?? inputProps?.id}
          name={name ?? inputProps?.name}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={displayValue}
          aria-invalid={hasDigits && !isValid}
          className={`rpiv-input ${inputClassName}`.trim()}
          onChange={handleInputChange}
          onBlur={onBlur}
          onFocus={onFocus}
        />
      </div>

      {isOpen && !isDropdownLocked && (
        <div
          className={`rpiv-dropdown ${dropdownClassName}`.trim()}
          role="listbox"
          aria-label="Select country"
        >
          {enableSearch && (
            <div className="rpiv-search-wrap">
              <input
                ref={searchInputRef}
                type="search"
                className="rpiv-search-input"
                placeholder={searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          <ul className="rpiv-country-list">
            {filteredCountries.length === 0 ? (
              <li className="rpiv-empty">{emptySearchText}</li>
            ) : (
              filteredCountries.map((option) => {
                const isSelected = option.isoLower === selectedCountry.isoLower;
                return (
                  <li
                    key={option.code}
                    role="option"
                    aria-selected={isSelected}
                    className={`rpiv-country-item ${
                      isSelected ? "rpiv-selected" : ""
                    }`.trim()}
                    onClick={() => handleSelectCountry(option)}
                  >
                    {showDropdownFlags && (
                      <span className="rpiv-flag" aria-hidden="true">
                        <CountryFlag code={option.code} />
                      </span>
                    )}
                    <span className="rpiv-country-name">{option.name}</span>
                    <span className="rpiv-country-dial">+{option.dialCode}</span>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
