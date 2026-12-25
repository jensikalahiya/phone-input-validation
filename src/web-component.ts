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
      "enable-search",
      "preferred-countries",
      "only-countries",
      "exclude-countries",
    ];
  }

  private countries: CountryOption[] = [];
  private selectedCountry!: CountryOption;
  private currentValue = "";
  private isOpen = false;
  private searchQuery = "";
  private initialized = false;

  private containerEl!: HTMLDivElement;
  private countryBtnEl!: HTMLButtonElement;
  private flagWrapEl!: HTMLSpanElement;
  private dialEl!: HTMLSpanElement;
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
    return isValidPhoneNumber(this.currentValue, this.selectedCountry?.code);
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
    this.countryBtnEl.disabled = disabled;
    this.inputEl.disabled = disabled;
    this.inputEl.placeholder =
      this.getAttribute("placeholder") || "Enter phone number";
    this.containerEl.classList.toggle("rpiv-disabled", disabled);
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
    this.countryBtnEl.setAttribute("aria-haspopup", "listbox");
    this.countryBtnEl.setAttribute("aria-expanded", "false");

    this.flagWrapEl = document.createElement("span");
    this.flagWrapEl.className = "rpiv-flag";

    this.dialEl = document.createElement("span");
    this.dialEl.className = "rpiv-dial-code";

    const arrowEl = document.createElement("span");
    arrowEl.className = "rpiv-arrow";
    arrowEl.textContent = "▾";

    this.countryBtnEl.append(this.flagWrapEl, this.dialEl, arrowEl);
    this.countryBtnEl.addEventListener("click", () => {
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
    this.flagWrapEl.innerHTML = renderFlagMarkup(this.selectedCountry.code);
    this.dialEl.textContent = `+${this.selectedCountry.dialCode}`;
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
    this.inputEl.value = national
      ? formatNationalAsYouType(national, this.selectedCountry.code)
      : "";
    const hasDigits = national.length > 0;
    const valid = hasDigits
      ? isValidPhoneNumber(this.currentValue, this.selectedCountry.code)
      : true;

    this.containerEl.classList.toggle("rpiv-valid", hasDigits && valid);
    this.containerEl.classList.toggle("rpiv-invalid", hasDigits && !valid);
    this.inputEl.setAttribute("aria-invalid", String(hasDigits && !valid));
  }

  private onInput(): void {
    const raw = this.inputEl.value;
    let nextDigits = raw.replace(/\D/g, "");

    if (raw.trim().startsWith("+")) {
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
    const valid = this.currentValue
      ? isValidPhoneNumber(this.currentValue, this.selectedCountry.code)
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
        this.selectedCountry.code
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
    if (this.isOpen || this.hasAttribute("disabled")) return;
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
    this.countryBtnEl.setAttribute("aria-expanded", "false");
    this.dropdownEl?.remove();
    this.dropdownEl = null;
    this.listEl = null;
  }

  private renderCountryList(): void {
    if (!this.listEl) return;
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

      const flagSpan = document.createElement("span");
      flagSpan.className = "rpiv-flag";
      flagSpan.innerHTML = renderFlagMarkup(option.code);

      const nameSpan = document.createElement("span");
      nameSpan.className = "rpiv-country-name";
      nameSpan.textContent = option.name;

      const dialSpan = document.createElement("span");
      dialSpan.className = "rpiv-country-dial";
      dialSpan.textContent = `+${option.dialCode}`;

      li.append(flagSpan, nameSpan, dialSpan);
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
