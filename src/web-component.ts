import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import {
  filterCountries,
  getCountryFlagSvg,
  type CountryOption,
} from "./countries";
import {
  clampPhoneDigits,
  formatNationalAsYouType,
  getPhoneNumberDetails,
  isValidPhoneNumber,
  type PhoneNumberDetails,
} from "./validation";

export interface PhoneChangeDetail {
  value: string;
  country: {
    name: string;
    countryCode: string;
    dialCode: string;
  };
  isValid: boolean;
  formattedValue: string;
  details: PhoneNumberDetails;
}

function parseListAttr(attr: string | null): string[] | undefined {
  if (!attr) return undefined;
  const items = attr
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}

function renderFlagMarkup(code: string): string {
  const svg = getCountryFlagSvg(code);
  if (svg) {
    return svg.replace("<svg ", '<svg class="rpiv-flag-svg" aria-hidden="true" ');
  }
  return `<span class="rpiv-flag-fallback">${code.toUpperCase()}</span>`;
}

const BaseHTMLElement =
  typeof HTMLElement !== "undefined" ? HTMLElement : (class {} as typeof HTMLElement);

/**
 * Framework-agnostic Custom Element (`<validated-phone-input>`) for Angular, Vue, Svelte, and Vanilla JS.
 */
export class ValidatedPhoneInputElement extends BaseHTMLElement {
  static get observedAttributes(): string[] {
    return [
      "country",
      "value",
      "placeholder",
      "disabled",
      "readonly",
      "required",
      "enable-search",
      "show-flag",
      "show-dropdown-flags",
      "show-dial-code",
      "disable-dropdown",
      "show-validation-state",
      "auto-format",
      "enforce-max-length",
      "mobile-only",
      "preferred-countries",
      "only-countries",
      "exclude-countries",
    ];
  }

  private countries: CountryOption[] = [];
  private selectedCountry!: CountryOption;
  private currentValue = "";
  private lastDisplayValue = "";
  private isOpen = false;
  private searchQuery = "";
  private initialized = false;

  private containerEl!: HTMLDivElement;
  private countryBtnEl!: HTMLButtonElement;
  private flagWrapEl!: HTMLSpanElement;
  private dialEl!: HTMLSpanElement;
  private arrowEl!: HTMLSpanElement;
  private inputEl!: HTMLInputElement;
  private dropdownEl: HTMLDivElement | null = null;
  private listEl: HTMLUListElement | null = null;

  private handleOutsideClick = (e: MouseEvent) => {
    if (this.isOpen && !this.contains(e.target as Node)) {
      this.closeDropdown();
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.isOpen && e.key === "Escape") {
      this.closeDropdown();
    }
  };

  connectedCallback(): void {
    if (!this.initialized) {
      this.buildDOM();
      this.initialized = true;
    }
    this.syncCountries();
    this.syncFromAttributes();
    document.addEventListener("mousedown", this.handleOutsideClick);
    document.addEventListener("keydown", this.handleKeyDown);
  }

  disconnectedCallback(): void {
    document.removeEventListener("mousedown", this.handleOutsideClick);
    document.removeEventListener("keydown", this.handleKeyDown);
  }

  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (!this.initialized || oldVal === newVal) return;
    if (
      name === "preferred-countries" ||
      name === "only-countries" ||
      name === "exclude-countries"
    ) {
      this.syncCountries();
    }
    this.syncFromAttributes();
  }

  get value(): string {
    return this.currentValue;
  }

  set value(val: string) {
    this.currentValue = val || "";
    this.renderInputState();
  }

  get isValid(): boolean {
    if (!this.currentValue) return false;
    const mobileOnly = this.getAttribute("mobile-only") !== "false";
    const valid = this.currentValue
      ? isValidPhoneNumber(this.currentValue, this.selectedCountry?.code, mobileOnly)
      : false;
    return valid;
  }

  private get isDropdownLocked(): boolean {
    return (
      this.hasAttribute("disabled") ||
      this.hasAttribute("disable-dropdown") ||
      this.countries.length <= 1
    );
  }

  private syncCountries(): void {
    this.countries = filterCountries(
      parseListAttr(this.getAttribute("only-countries")),
      parseListAttr(this.getAttribute("exclude-countries")),
      parseListAttr(this.getAttribute("preferred-countries"))
    );
    const iso = (this.getAttribute("country") || "us").toLowerCase();
    this.selectedCountry =
      this.countries.find((c) => c.isoLower === iso) ??
      this.countries[0] ?? {
        code: "US" as CountryCode,
        isoLower: "us",
        name: "United States",
        dialCode: "1",
        flag: "",
      };
  }

  private syncFromAttributes(): void {
    const attrVal = this.getAttribute("value");
    if (attrVal !== null) {
      this.currentValue = attrVal;
    }
    const iso = this.getAttribute("country");
    if (iso) {
      const match = this.countries.find((c) => c.isoLower === iso.toLowerCase());
      if (match) this.selectedCountry = match;
    }
    const disabled = this.hasAttribute("disabled");
    const locked = this.isDropdownLocked;
    this.countryBtnEl.disabled = disabled || locked;
    this.countryBtnEl.classList.toggle("rpiv-locked", locked);
    this.inputEl.disabled = disabled;
    this.inputEl.readOnly = this.hasAttribute("readonly");
    this.inputEl.required = this.hasAttribute("required");
    this.inputEl.placeholder =
      this.getAttribute("placeholder") || "Enter phone number";
    this.containerEl.classList.toggle("rpiv-disabled", disabled);
    if (locked && this.isOpen) {
      this.closeDropdown();
    }
    this.renderCountryButton();
    this.renderInputState();
  }

  private buildDOM(): void {
    this.innerHTML = "";
    this.containerEl = document.createElement("div");
    this.containerEl.className = "rpiv-container";

    const controlEl = document.createElement("div");
    controlEl.className = "rpiv-control";

    this.countryBtnEl = document.createElement("button");
    this.countryBtnEl.type = "button";
    this.countryBtnEl.className = "rpiv-country-btn";

    this.flagWrapEl = document.createElement("span");
    this.flagWrapEl.className = "rpiv-flag";

    this.dialEl = document.createElement("span");
    this.dialEl.className = "rpiv-dial-code";

    this.arrowEl = document.createElement("span");
    this.arrowEl.className = "rpiv-arrow";
    this.arrowEl.textContent = "▾";

    this.countryBtnEl.append(this.flagWrapEl, this.dialEl, this.arrowEl);
    this.countryBtnEl.addEventListener("click", () => {
      if (this.isDropdownLocked) return;
      if (this.isOpen) this.closeDropdown();
      else this.openDropdown();
    });

    this.inputEl = document.createElement("input");
    this.inputEl.type = "tel";
    this.inputEl.inputMode = "tel";
    this.inputEl.className = "rpiv-input";
    this.inputEl.addEventListener("input", () => this.onInput());

    controlEl.append(this.countryBtnEl, this.inputEl);
    this.containerEl.appendChild(controlEl);
    this.appendChild(this.containerEl);
  }

  private renderCountryButton(): void {
    const showFlag = this.getAttribute("show-flag") !== "false";
    const showDialCode = this.getAttribute("show-dial-code") !== "false";
    const locked = this.isDropdownLocked;

    this.countryBtnEl.style.display =
      showFlag || showDialCode || !locked ? "" : "none";

    this.flagWrapEl.style.display = showFlag ? "" : "none";
    this.flagWrapEl.innerHTML = showFlag
      ? renderFlagMarkup(this.selectedCountry.code)
      : "";

    this.dialEl.style.display = showDialCode || !showFlag ? "" : "none";
    this.dialEl.textContent = showDialCode
      ? `+${this.selectedCountry.dialCode}`
      : !showFlag
      ? this.selectedCountry.code
      : "";

    this.arrowEl.style.display = locked ? "none" : "";

    if (locked) {
      this.countryBtnEl.removeAttribute("aria-haspopup");
      this.countryBtnEl.removeAttribute("aria-expanded");
    } else {
      this.countryBtnEl.setAttribute("aria-haspopup", "listbox");
      this.countryBtnEl.setAttribute("aria-expanded", String(this.isOpen));
    }

    this.countryBtnEl.setAttribute(
      "aria-label",
      `Selected country: ${this.selectedCountry.name} (+${this.selectedCountry.dialCode})`
    );
  }

  private extractNationalDigits(): string {
    const digits = this.currentValue.replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith(this.selectedCountry.dialCode)) {
      return digits.slice(this.selectedCountry.dialCode.length);
    }
    return digits;
  }

  private renderInputState(): void {
    const national = this.extractNationalDigits();
    const autoFormat = this.getAttribute("auto-format") !== "false";
    const formatted = national
      ? autoFormat
        ? formatNationalAsYouType(national, this.selectedCountry.code)
        : national
      : "";
    this.lastDisplayValue = formatted;
    this.inputEl.value = formatted;

    const hasDigits = national.length > 0;
    const mobileOnly = this.getAttribute("mobile-only") !== "false";
    const valid = hasDigits
      ? isValidPhoneNumber(this.currentValue, this.selectedCountry.code, mobileOnly)
      : true;
    const showValidationState =
      this.getAttribute("show-validation-state") !== "false";

    this.containerEl.classList.toggle(
      "rpiv-valid",
      showValidationState && hasDigits && valid
    );
    this.containerEl.classList.toggle(
      "rpiv-invalid",
      showValidationState && hasDigits && !valid
    );
    this.inputEl.setAttribute("aria-invalid", String(hasDigits && !valid));
  }

  private onInput(): void {
    const raw = this.inputEl.value;
    const prevDigits = this.extractNationalDigits();
    const autoFormat = this.getAttribute("auto-format") !== "false";
    let nextDigits = raw.replace(/\D/g, "");

    if (
      autoFormat &&
      raw.length < this.lastDisplayValue.length &&
      nextDigits === prevDigits &&
      nextDigits.length > 0
    ) {
      nextDigits = nextDigits.slice(0, -1);
    }

    if (!this.hasAttribute("disable-dropdown") && raw.trim().startsWith("+")) {
      const parsed = parsePhoneNumberFromString(raw.trim());
      if (parsed?.country) {
        const matched = this.countries.find((c) => c.code === parsed.country);
        if (matched) {
          this.selectedCountry = matched;
          this.renderCountryButton();
          nextDigits = parsed.nationalNumber;
        }
      }
    }

    if (this.getAttribute("enforce-max-length") !== "false") {
      nextDigits = clampPhoneDigits(nextDigits, this.selectedCountry.code);
    }

    this.currentValue = nextDigits
      ? `${this.selectedCountry.dialCode}${nextDigits}`
      : "";
    this.renderInputState();
    this.emitChange(nextDigits);
  }

  private emitChange(nationalDigits: string): void {
    const formattedValue = nationalDigits
      ? `+${this.selectedCountry.dialCode} ${formatNationalAsYouType(
          nationalDigits,
          this.selectedCountry.code
        )}`
      : "";
    const mobileOnly = this.getAttribute("mobile-only") !== "false";
    const valid = this.currentValue
      ? isValidPhoneNumber(this.currentValue, this.selectedCountry.code, mobileOnly)
      : false;

    const detail: PhoneChangeDetail = {
      value: this.currentValue,
      country: {
        name: this.selectedCountry.name,
        countryCode: this.selectedCountry.isoLower,
        dialCode: this.selectedCountry.dialCode,
      },
      isValid: valid,
      formattedValue,
      details: getPhoneNumberDetails(
        this.currentValue,
        this.selectedCountry.code,
        mobileOnly
      ),
    };

    this.dispatchEvent(
      new CustomEvent("phone-change", {
        detail,
        bubbles: true,
        composed: true,
      })
    );
  }

  private openDropdown(): void {
    if (this.isOpen || this.isDropdownLocked) return;
    this.isOpen = true;
    this.searchQuery = "";
    this.countryBtnEl.setAttribute("aria-expanded", "true");

    this.dropdownEl = document.createElement("div");
    this.dropdownEl.className = "rpiv-dropdown";
    this.dropdownEl.setAttribute("role", "listbox");

    const enableSearch = this.getAttribute("enable-search") !== "false";
    let searchInput: HTMLInputElement | null = null;
    if (enableSearch) {
      const searchWrap = document.createElement("div");
      searchWrap.className = "rpiv-search-wrap";
      searchInput = document.createElement("input");
      searchInput.type = "search";
      searchInput.className = "rpiv-search-input";
      searchInput.placeholder = "Search country or code...";
      searchInput.addEventListener("input", () => {
        this.searchQuery = searchInput!.value;
        this.renderCountryList();
      });
      searchWrap.appendChild(searchInput);
      this.dropdownEl.appendChild(searchWrap);
    }

    this.listEl = document.createElement("ul");
    this.listEl.className = "rpiv-country-list";
    this.dropdownEl.appendChild(this.listEl);
    this.containerEl.appendChild(this.dropdownEl);

    this.renderCountryList();
    searchInput?.focus();
  }

  private closeDropdown(): void {
    this.isOpen = false;
    if (!this.isDropdownLocked) {
      this.countryBtnEl.setAttribute("aria-expanded", "false");
    }
    this.dropdownEl?.remove();
    this.dropdownEl = null;
    this.listEl = null;
  }

  private renderCountryList(): void {
    if (!this.listEl) return;
    const showDropdownFlags =
      this.getAttribute("show-dropdown-flags") !== "false";
    const q = this.searchQuery.trim().toLowerCase();
    const filtered = q
      ? this.countries.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.isoLower.includes(q) ||
            `+${c.dialCode}`.includes(q) ||
            c.dialCode.includes(q)
        )
      : this.countries;

    this.listEl.innerHTML = "";
    if (filtered.length === 0) {
      const empty = document.createElement("li");
      empty.className = "rpiv-empty";
      empty.textContent = "No countries found";
      this.listEl.appendChild(empty);
      return;
    }

    for (const option of filtered) {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      const isSelected = option.isoLower === this.selectedCountry.isoLower;
      li.setAttribute("aria-selected", String(isSelected));
      li.className = `rpiv-country-item${isSelected ? " rpiv-selected" : ""}`;

      if (showDropdownFlags) {
        const flagSpan = document.createElement("span");
        flagSpan.className = "rpiv-flag";
        flagSpan.innerHTML = renderFlagMarkup(option.code);
        li.appendChild(flagSpan);
      }

      const nameSpan = document.createElement("span");
      nameSpan.className = "rpiv-country-name";
      nameSpan.textContent = option.name;

      const dialSpan = document.createElement("span");
      dialSpan.className = "rpiv-country-dial";
      dialSpan.textContent = `+${option.dialCode}`;

      li.append(nameSpan, dialSpan);
      li.addEventListener("click", () => {
        let national = this.extractNationalDigits();
        if (this.getAttribute("enforce-max-length") !== "false") {
          national = clampPhoneDigits(national, option.code);
        }
        this.selectedCountry = option;
        this.currentValue = national ? `${option.dialCode}${national}` : "";
        this.renderCountryButton();
        this.renderInputState();
        this.closeDropdown();
        this.emitChange(national);
      });

      this.listEl.appendChild(li);
    }
  }
}

/**
 * Registers the `<validated-phone-input>` custom element if not already registered.
 */
export function registerValidatedPhoneInput(
  tagName = "validated-phone-input"
): void {
  if (typeof customElements !== "undefined" && !customElements.get(tagName)) {
    customElements.define(tagName, ValidatedPhoneInputElement);
  }
}

registerValidatedPhoneInput();
