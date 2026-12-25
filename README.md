# phone-input-validation

A universal, zero-UI-dependency phone input & international validation package for **React, Next.js, Angular, Vue, Svelte, and Vanilla JS**, powered by [`libphonenumber-js`](https://www.npmjs.com/package/libphonenumber-js) and offline SVG flags (`country-flag-icons`).

[![npm version](https://img.shields.io/npm/v/phone-input-validation.svg)](https://www.npmjs.com/package/phone-input-validation)
[![license](https://img.shields.io/npm/l/phone-input-validation.svg)](./LICENSE)
[![CI](https://github.com/jensikalahiya/phone-input-validation/actions/workflows/ci.yml/badge.svg)](https://github.com/jensikalahiya/phone-input-validation/actions/workflows/ci.yml)

**[Live Country-Wise Demo](https://jensikalahiya.github.io/phone-input-validation/)**

---

## Features

- **Works everywhere:**
  - `phone-input-validation` — framework-agnostic validation & country utilities (Node.js, Angular, Vue, Svelte, React, Next.js)
  - `phone-input-validation/react` — `"use client"` React 18/19 & Next.js component (`<ValidatedPhoneInput />`)
  - `phone-input-validation/web-component` — standard Custom Element (`<validated-phone-input>`) for Angular, Vue, Svelte, and plain HTML
- **Crisp offline SVG flags** — renders properly on Windows, macOS, Linux, iOS, and Android with **no CDN required**
- **All 245 countries** with searchable dropdown, dial codes, and `AsYouType` national formatting
- **Auto-detects pasted international numbers** (`+91 98765 43210` switches country automatically)

---

## Installation

```bash
npm install phone-input-validation
```

Import the stylesheet once in your app:

```ts
import "phone-input-validation/style.css";
```

---

## Framework Usage

### 1. React & Next.js (App Router / Pages Router)

```tsx
"use client"; // Needed in Next.js App Router client components

import { useState } from "react";
import { ValidatedPhoneInput } from "phone-input-validation/react";
import "phone-input-validation/style.css";

export function ContactForm() {
  const [phone, setPhone] = useState("");
  const [isValid, setIsValid] = useState(false);

  return (
    <div>
      <ValidatedPhoneInput
        country="us"
        preferredCountries={["us", "in", "gb", "ae"]}
        enableSearch
        value={phone}
        onChange={(value, country, valid) => {
          setPhone(value);
          setIsValid(valid);
          console.log({ value, country, valid });
        }}
      />
      <p>{phone ? (isValid ? "Valid number" : "Invalid number") : "Enter a phone number"}</p>
    </div>
  );
}
```

### 2. Angular

1. Add `CUSTOM_ELEMENTS_SCHEMA` to your standalone component (or `NgModule`):

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import "phone-input-validation/web-component";
// Also include "node_modules/phone-input-validation/style.css" in angular.json styles (or styles.css)

@Component({
  selector: "app-phone-form",
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <validated-phone-input
      country="in"
      preferred-countries="in,us,gb,ae"
      placeholder="Enter phone number"
      (phone-change)="onPhoneChange($event)"
    ></validated-phone-input>
    <p>Valid: {{ isValid }} | Value: {{ phone }}</p>
  `,
})
export class PhoneFormComponent {
  phone = "";
  isValid = false;

  onPhoneChange(event: Event) {
    const detail = (event as CustomEvent).detail;
    this.phone = detail.value;
    this.isValid = detail.isValid;
  }
}
```

### 3. Vue 3

```vue
<script setup lang="ts">
import { ref } from "vue";
import "phone-input-validation/web-component";
import "phone-input-validation/style.css";

const phone = ref("");
const isValid = ref(false);

function onPhoneChange(event: CustomEvent) {
  phone.value = event.detail.value;
  isValid.value = event.detail.isValid;
}
</script>

<template>
  <validated-phone-input
    country="us"
    preferred-countries="us,in,gb"
    @phone-change="onPhoneChange"
  />
  <p>Valid: {{ isValid }} | Value: {{ phone }}</p>
</template>
```

### 4. Vanilla JS / HTML

```html
<validated-phone-input country="gb" preferred-countries="gb,us,in"></validated-phone-input>

<script type="module">
  import "phone-input-validation/web-component";
  import "phone-input-validation/style.css";

  const el = document.querySelector("validated-phone-input");
  el.addEventListener("phone-change", (e) => {
    console.log(e.detail); // { value, country, isValid, formattedValue, details }
  });
</script>
```

### 5. Core Validation API (Any JS/TS or Backend)

```ts
import {
  isValidPhoneNumber,
  getPhoneNumberDetails,
} from "phone-input-validation";

isValidPhoneNumber("12015550123"); // true
isValidPhoneNumber("+919876543210"); // true
isValidPhoneNumber("12345"); // false

const details = getPhoneNumberDetails("442079460958");
// {
//   isValid: true,
//   isPossible: true,
//   country: "GB",
//   countryCallingCode: "44",
//   nationalNumber: "2079460958",
//   e164: "+442079460958",
//   international: "+44 20 7946 0958",
//   national: "020 7946 0958",
//   uri: "tel:+44-20-7946-0958"
// }
```

---

## API Reference

### Package Exports

| Import Path | Contents |
| --- | --- |
| `phone-input-validation` | `isValidPhoneNumber`, `getPhoneNumberDetails`, `getCountryPhoneRegex`, `validatePhoneWithRegex`, `formatNationalAsYouType`, `getAllCountries`, `filterCountries`, `getCountryFlag`, `getCountryFlagSvg` |
| `phone-input-validation/react` | `ValidatedPhoneInput`, `CountryFlag`, plus all core helpers & types (`"use client"` included) |
| `phone-input-validation/web-component` | Registers `<validated-phone-input>` (`ValidatedPhoneInputElement`, `registerValidatedPhoneInput`) |
| `phone-input-validation/style.css` | Self-contained component stylesheet |

### React `<ValidatedPhoneInput />` Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` / `defaultValue` | `string` | `undefined` / `""` | Controlled or uncontrolled phone value. |
| `country` | `string` | `"us"` | Default ISO 3166-1 alpha-2 country code. |
| `preferredCountries` | `string[]` | `undefined` | ISO codes pinned at the top of the dropdown. |
| `onlyCountries` | `string[]` | `undefined` | Restrict dropdown to only these ISO codes. |
| `excludeCountries` | `string[]` | `undefined` | Exclude these ISO codes from the dropdown. |
| `showFlag` | `boolean` | `true` | Show flag icon in the country selector button. |
| `showDropdownFlags` | `boolean` | `true` | Show flag icons inside the country dropdown list. |
| `showDialCode` | `boolean` | `true` | Show dial code (e.g. `+91`) in the selector button. |
| `disableDropdown` | `boolean` | `false` | Lock to `country` and disable opening the dropdown (single-country mode). |
| `showValidationState` | `boolean` | `true` | Apply built-in green/red border classes (`rpiv-valid` / `rpiv-invalid`). |
| `enableSearch` | `boolean` | `true` | Show search input inside the country dropdown. |
| `autoFormat` | `boolean` | `true` | Format national number as the user types. |
| `enforceMaxLength` | `boolean` | `true` | Prevent typing beyond the country's maximum valid length. |
| `disabled` / `readOnly` / `required` | `boolean` | `false` | Standard HTML input states. |
| `onChange` | `(value, country, isValid, event, formattedValue) => void` | `undefined` | Called on phone or country change. |

### Web Component `<validated-phone-input>` Attributes & Events

- **Attributes:** `country`, `value`, `placeholder`, `disabled`, `readonly`, `required`, `show-flag` (`"false"`), `show-dropdown-flags` (`"false"`), `show-dial-code` (`"false"`), `disable-dropdown`, `show-validation-state` (`"false"`), `auto-format` (`"false"`), `enforce-max-length` (`"false"`), `enable-search` (`"false"`), `preferred-countries` (comma-separated, e.g. `"in,us,gb"`), `only-countries`, `exclude-countries`.
- **Event:** `phone-change` (`CustomEvent<PhoneChangeDetail>`) with `{ value, country, isValid, formattedValue, details }`.

### React Hook: `usePhoneValidation(initialCountry?, initialValue?)`

```tsx
import { ValidatedPhoneInput, usePhoneValidation } from "phone-input-validation/react";

export function QuickForm() {
  const phone = usePhoneValidation("in");

  return (
    <div>
      <ValidatedPhoneInput {...phone.inputProps} />
      <p>Valid: {String(phone.isValid)} | E.164: {phone.details.e164}</p>
      <button type="button" onClick={phone.reset}>Reset</button>
    </div>
  );
}
```

---

## Running the Interactive Country-Wise Demo

```bash
npm install
npm run demo
```

Open the local URL printed by Vite in your browser to test live validation, parsed outputs, and all 245 countries.

---

## License

[MIT](./LICENSE)
