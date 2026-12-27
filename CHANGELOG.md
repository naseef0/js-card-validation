# Changelog

## 2.0.4

- Added React Hook Form, Zod and Yup examples to the README. No code changes.

## 2.0.3

- Rewrote the README: an example for every function, and advice on when to show errors while the user types. No code changes.

## 2.0.2

- Added a [live demo](https://naseef0.github.io/js-card-validation/), which is now the package homepage.
- Added React and Vue examples to the README. No code changes.

## 2.0.1

- Clearer package description, keywords and README introduction. No code changes.

## 2.0.0

### Breaking changes

- `isValidCardNumber` now checks the Luhn checksum, rejects anything but digits, spaces and dashes, and returns `false` when the number does not belong to the given `type`. It always returns a boolean.
- `isValidCardLength` uses the lengths of the recognised card type. The 16-digit default only applies to unrecognised cards.
- Card details are read-only and no longer include `imageUrl`, which pointed to files that were not in the package.
- Lookups return `null`, not `undefined`, when there is no match.
- `formatCardNumber` removes letters and formats Amex as 4-6-5.
- Only `js-card-validation` and `js-card-validation/main.js` can be imported. `js-card-validation/index.js` is gone.
- Node.js 18 or later is required.

### Added

- Discover, Diners Club, JCB, UnionPay, Maestro and RuPay.
- 13 and 19-digit Visa numbers.
- `validateCardNumber`, which explains why a number is invalid.
- `isValidCvv` and `isValidExpiry`.
- `formatCardNumberValue`, which formats a string without an input event.
- TypeScript types.

### Fixed

- `require("js-card-validation")` crashed recent versions of Node.js. The `esm` dependency has been removed.
- Named ES module imports failed in Node.js.
- MasterCard is recognised while the number is being typed.
- Numbers containing spaces or dashes are accepted.

### Deprecated

- `getCardDetailsByDetails`: use `getCardDetailsByType`.
- `getCardDefaultImageByDetails`: always returns `""`.
