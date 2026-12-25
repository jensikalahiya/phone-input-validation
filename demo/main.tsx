import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { getExampleNumber, type CountryCode } from "libphonenumber-js";
import examples from "libphonenumber-js/examples.mobile.json";
import {
  CountryFlag,
  ValidatedPhoneInput,
  getAllCountries,
  getCountryPhoneRegex,
  getPhoneNumberDetails,
  type CountryOption,
} from "phone-input-validation/react";
import "phone-input-validation/style.css";
import "./demo.css";

interface CountryDemoItem extends CountryOption {
  exampleDigits: string;
  exampleFormatted: string;
}

const QUICK_COUNTRIES: CountryCode[] = [
  "US",
  "IN",
  "GB",
  "DE",
  "FR",
  "CA",
  "AU",
  "JP",
  "BR",
  "AE",
];

function buildCountryDemoList(): CountryDemoItem[] {
  return getAllCountries().map((item) => {
    const example = getExampleNumber(item.code, examples);
    return {
      ...item,
      exampleDigits: example ? example.number.replace(/^\+/, "") : item.dialCode,
      exampleFormatted: example
        ? example.formatInternational()
        : `+${item.dialCode}`,
    };
  });
}

function Demo() {
  const allCountries = useMemo(() => buildCountryDemoList(), []);
  const [selectedCountry, setSelectedCountry] = useState("us");
  const [phone, setPhone] = useState("12015550123");
  const [valid, setValid] = useState(true);
  const [search, setSearch] = useState("");
  const [showFlag, setShowFlag] = useState(true);
  const [showDialCode, setShowDialCode] = useState(true);
  const [disableDropdown, setDisableDropdown] = useState(false);
  const [showValidationState, setShowValidationState] = useState(true);
  const [autoFormat, setAutoFormat] = useState(true);
  const [enforceMaxLength, setEnforceMaxLength] = useState(true);
  const [mobileOnly, setMobileOnly] = useState(true);

  const activeCountryItem = useMemo(
    () => allCountries.find((item) => item.isoLower === selectedCountry),
    [allCountries, selectedCountry]
  );

  const countryUpper = selectedCountry.toUpperCase() as CountryCode;

  const details = useMemo(
    () => getPhoneNumberDetails(phone, countryUpper, mobileOnly),
    [phone, countryUpper, mobileOnly]
  );

  const nationalRegex = useMemo(
    () =>
      getCountryPhoneRegex(countryUpper, {
        format: "national",
        strictMobile: mobileOnly,
      }),
    [countryUpper, mobileOnly]
  );

  const e164Regex = useMemo(
    () =>
      getCountryPhoneRegex(countryUpper, {
        format: "e164",
        strictMobile: mobileOnly,
      }),
    [countryUpper, mobileOnly]
  );

  const quickPresets = useMemo(
    () =>
      QUICK_COUNTRIES.map((code) =>
        allCountries.find((item) => item.code === code)
      ).filter((item): item is CountryDemoItem => Boolean(item)),
    [allCountries]
  );

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allCountries;
    return allCountries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.isoLower.includes(q) ||
        `+${c.dialCode}`.includes(q)
    );
  }, [allCountries, search]);

  const selectPreset = (item: CountryDemoItem) => {
    setSelectedCountry(item.isoLower);
    setPhone(item.exampleDigits);
    setValid(true);
  };

  return (
    <main className="page">
      <header className="hero">
        <span className="badge">phone-input-validation</span>
        <h1>Universal Phone Input &amp; Country-Wise Validation</h1>
        <p>
          Works in React, Next.js, Angular, Vue, and Vanilla JS across{" "}
          {allCountries.length} countries with crisp offline SVG flags.
        </p>
      </header>

      <section className="card">
        <div className="input-row">
          <div className="input-col">
            <label className="label" htmlFor="phone-demo-input">
              Phone Number{" "}
              {activeCountryItem && (
                <span className="format-hint">
                  (Format: {activeCountryItem.exampleFormatted})
                </span>
              )}
            </label>
            <ValidatedPhoneInput
              id="phone-demo-input"
              country={selectedCountry}
              value={phone}
              showFlag={showFlag}
              showDropdownFlags={showFlag}
              showDialCode={showDialCode}
              disableDropdown={disableDropdown}
              showValidationState={showValidationState}
              autoFormat={autoFormat}
              enforceMaxLength={enforceMaxLength}
              mobileOnly={mobileOnly}
              placeholder={
                activeCountryItem
                  ? activeCountryItem.exampleFormatted
                  : "Enter phone number"
              }
              preferredCountries={["us", "in", "gb", "ae"]}
              enableSearch
              onChange={(value, country, isValid) => {
                setPhone(value);
                setValid(isValid);
                if (country.countryCode) {
                  setSelectedCountry(country.countryCode);
                }
              }}
            />
          </div>

          <div className="status-col">
            <span className="label">Validation Status</span>
            <div
              aria-live="polite"
              className={`status-pill ${
                !phone ? "neutral" : valid ? "valid" : "invalid"
              }`}
            >
              {!phone
                ? "Enter a phone number"
                : valid
                ? "Valid international number"
                : "Invalid phone number"}
            </div>
          </div>
        </div>

        <div className="options-bar">
          <span className="label">Customize Options (live preview):</span>
          <div className="options-list">
            <label className="option-check">
              <input
                type="checkbox"
                checked={showFlag}
                onChange={(e) => setShowFlag(e.target.checked)}
              />
              Show Flag
            </label>
            <label className="option-check">
              <input
                type="checkbox"
                checked={showDialCode}
                onChange={(e) => setShowDialCode(e.target.checked)}
              />
              Show Dial Code
            </label>
            <label className="option-check">
              <input
                type="checkbox"
                checked={disableDropdown}
                onChange={(e) => setDisableDropdown(e.target.checked)}
              />
              Single-Country Lock (disableDropdown)
            </label>
            <label className="option-check">
              <input
                type="checkbox"
                checked={showValidationState}
                onChange={(e) => setShowValidationState(e.target.checked)}
              />
              Validation Border
            </label>
            <label className="option-check">
              <input
                type="checkbox"
                checked={autoFormat}
                onChange={(e) => setAutoFormat(e.target.checked)}
              />
              Auto-Format
            </label>
            <label className="option-check">
              <input
                type="checkbox"
                checked={enforceMaxLength}
                onChange={(e) => setEnforceMaxLength(e.target.checked)}
              />
              Enforce Max Length
            </label>
            <label className="option-check">
              <input
                type="checkbox"
                checked={mobileOnly}
                onChange={(e) => setMobileOnly(e.target.checked)}
              />
              Mobile Only
            </label>
          </div>
        </div>

        <div className="presets">
          <span className="label">Quick Country Presets (click to test):</span>
          <div className="preset-list">
            {quickPresets.map((item) => (
              <button
                key={item.code}
                type="button"
                className={`preset-btn ${
                  selectedCountry === item.isoLower ? "active" : ""
                }`}
                onClick={() => selectPreset(item)}
              >
                <CountryFlag code={item.code} className="demo-flag" />{" "}
                {item.code} (+{item.dialCode})
              </button>
            ))}
            <button
              type="button"
              className="preset-btn clear"
              onClick={() => {
                setPhone("");
                setValid(false);
              }}
            >
              Clear
            </button>
          </div>
        </div>

        <div className="details-box">
          <h2>Parsed Output (getPhoneNumberDetails)</h2>
          <div className="details-list">
            <div className="detail-item">
              <span>Raw Value</span>
              <code>{phone || "-"}</code>
            </div>
            <div className="detail-item">
              <span>isValid</span>
              <code>{String(details.isValid)}</code>
            </div>
            <div className="detail-item">
              <span>isPossible</span>
              <code>{String(details.isPossible)}</code>
            </div>
            <div className="detail-item">
              <span>Country</span>
              <code>{details.country || "-"}</code>
            </div>
            <div className="detail-item">
              <span>E.164</span>
              <code>{details.e164 || "-"}</code>
            </div>
            <div className="detail-item">
              <span>International</span>
              <code>{details.international || "-"}</code>
            </div>
            <div className="detail-item">
              <span>National</span>
              <code>{details.national || "-"}</code>
            </div>
            <div className="detail-item">
              <span>URI</span>
              <code>{details.uri || "-"}</code>
            </div>
            <div className="detail-item">
              <span>National Regex</span>
              <code>{nationalRegex?.source || "-"}</code>
            </div>
            <div className="detail-item">
              <span>Strict E.164 Regex</span>
              <code>{e164Regex?.source || "-"}</code>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="explorer-header">
          <div>
            <h2>All Countries Directory ({filteredCountries.length})</h2>
            <p className="muted">
              Click any country to load its dial code and valid example number.
            </p>
          </div>
          <input
            type="search"
            className="search-input"
            placeholder="Search country, ISO (US), or +code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table className="country-table">
            <thead>
              <tr>
                <th>Flag</th>
                <th>ISO</th>
                <th>Country</th>
                <th>Dial Code</th>
                <th>Valid Example</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredCountries.map((item) => (
                <tr
                  key={item.code}
                  className={
                    selectedCountry === item.isoLower ? "row-active" : ""
                  }
                >
                  <td>
                    <CountryFlag code={item.code} className="demo-flag" />
                  </td>
                  <td>
                    <code>{item.code}</code>
                  </td>
                  <td>{item.name}</td>
                  <td>+{item.dialCode}</td>
                  <td>
                    <code>{item.exampleFormatted}</code>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="try-btn"
                      onClick={() => selectPreset(item)}
                    >
                      Test
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Demo />);
