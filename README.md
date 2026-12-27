# js-card-validation

[![npm version](https://img.shields.io/npm/v/js-card-validation)](https://www.npmjs.com/package/js-card-validation)
[![Tests](https://github.com/naseef0/js-card-validation/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/naseef0/js-card-validation/actions/workflows/test.yml)
[![Minified and compressed size](https://img.shields.io/bundlejs/size/js-card-validation)](https://bundlejs.com/?q=js-card-validation)
[![MIT license](https://img.shields.io/npm/l/js-card-validation)](https://github.com/naseef0/js-card-validation/blob/main/LICENSE)

JavaScript credit card validation for Node.js 18+ and browsers. No dependencies, and TypeScript types are included.

**[Try the live demo](https://naseef0.github.io/js-card-validation/)**

A mistyped card number usually comes back as a declined payment, and the customer has to work out why. This package finds the mistake in the form instead. It recognises the card from its first digits, formats the number as it is typed, and tells you exactly what is wrong so you can show a helpful message.

- Validate credit and debit card numbers with the Luhn checksum
- Detect the card type: Visa, MasterCard, Amex, Discover, Diners Club, JCB, UnionPay, Maestro and RuPay
- Check CVV codes and expiry dates
- Format card number inputs without moving the caret

## Install

```sh
npm install js-card-validation
```

## Quick start

```js
import { validateCardNumber, isValidExpiry, isValidCvv } from "js-card-validation";
// or: const { validateCardNumber, isValidExpiry, isValidCvv } = require("js-card-validation");

validateCardNumber("4111 1111 1111 1111"); // { valid: true, reason: null }
validateCardNumber("4111 1111 1111 1112"); // { valid: false, reason: "checksum" }

isValidExpiry("01", "20"); // false (expired)
isValidCvv("123", "Visa"); // true
```

Pass card numbers and security codes as strings. Spaces and dashes in card numbers are ignored.

A valid number only means it is well formed. It does not mean the card exists or can be charged.

## Contents

- [Supported cards](#supported-cards)
- [Validating while the user types](#validating-while-the-user-types)
- [API](#api)
- [React](#react) and [Vue](#vue) examples
- [React Hook Form, Zod and Yup](#react-hook-form-zod-and-yup) examples
- [Upgrading from version 1](#upgrading-from-version-1)
- [Development](#development)

## Supported cards

| Card | Code | Digits | CVV digits |
| --- | --- | --- | --- |
| Visa | `Visa` | 13, 16 or 19 | 3 |
| MasterCard | `MasterCard` | 16 | 3 |
| American Express | `Amex` | 15 | 4 |
| Discover | `Discover` | 16 or 19 | 3 |
| Diners Club | `Diners` | 14, 16 or 19 | 3 |
| JCB | `JCB` | 16 to 19 | 3 |
| UnionPay | `UnionPay` | 16 to 19 | 3 |
| Maestro | `Maestro` | 12 to 19 | 3 |
| RuPay | `RuPay` | 16 | 3 |

- Numbers starting with 62 are reported as UnionPay, including those that also run on Discover.
- UnionPay numbers are not checked with the Luhn checksum, because some genuine cards do not follow it.

Need another card? [Open an issue](https://github.com/naseef0/js-card-validation/issues/new) with its name and the digits its numbers start with. Never post a full card number.

## Validating while the user types

An unfinished number is not a mistake, so do not show every failure straight away. This is what a form can do at each step:

| Input | `reason` | Card type | While typing | When the user leaves the field |
| --- | --- | --- | --- | --- |
| *(empty)* | `empty` | | Nothing | Ask for a number |
| `4` | `length` | Visa | Show the card type | Show an error |
| `4111` | `length` | Visa | Show the card type | Show an error |
| `4111x` | `invalid-characters` | Visa | **Show an error** | Show an error |
| `4111 1111 1111 1` | `checksum` | Visa | Show the card type | Show an error |
| `4111 1111 1111 1112` | `checksum` | Visa | Show the card type | Show an error |
| `4111 1111 1111 1111` | `null` | Visa | Show it is valid | Show it is valid |

Wait until the user leaves the field before showing a `checksum` error. Some cards have more than one valid length, so a 16-digit Visa number fails the checksum for a moment when it reaches 13 digits.

If you use `formatCardNumber`, letters are removed as they are typed and `invalid-characters` never appears.

## API

### `validateCardNumber(cardNumber, type?)`

Checks a number and explains why it failed. The card type must be supported, and the length and Luhn checksum must be correct.

```js
validateCardNumber("4111 1111 1111 1111");         // { valid: true, reason: null }
validateCardNumber("4111 1111 1111 1112");         // { valid: false, reason: "checksum" }
validateCardNumber("4111 1111 1111 1111", "Amex"); // { valid: false, reason: "type-mismatch" }
```

| `reason` | Meaning |
| --- | --- |
| `null` | The number is valid |
| `empty` | Nothing was entered |
| `invalid-characters` | Something other than digits, spaces and dashes |
| `unknown-type` | Not a supported card |
| `type-mismatch` | Not the card type you passed |
| `length` | Too short or too long for the card type |
| `checksum` | Probably a typing mistake |

### `isValidCardNumber(cardNumber, type?)`

The same check as `validateCardNumber`, when you only need `true` or `false`.

```js
isValidCardNumber("4111 1111 1111 1111");         // true
isValidCardNumber("4111 1111 1111 1111", "Amex"); // false
```

### `isValidCardLength(cardNumber)`

Checks only the number of digits. Unrecognised cards must have 16.

```js
isValidCardLength("378282246310005"); // true (Amex has 15)
isValidCardLength("4111");            // false
```

### `isValidExpiry(month, year, now?)`

Checks that the date is real, has not passed and is at most 20 years ahead. A card is valid until the end of its expiry month. The year can have two or four digits. Pass `now` to compare with a date other than today.

```js
isValidExpiry("01", "20");                         // false (expired)
isValidExpiry("13", "2030");                       // false (no such month)
isValidExpiry(6, 2030, new Date("2030-06-15"));    // true
```

### `isValidCvv(cvv, type?)`

Checks the number of digits in the security code. Without `type`, 3 or 4 digits are accepted.

```js
isValidCvv("123", "Visa");  // true
isValidCvv("123", "Amex");  // false (Amex has 4)
isValidCvv("1234");         // true
```

### `getCardNumberDetails(cardNumber)`

Recognises the card from a full or partial number. Returns `null` if it is not recognised.

```js
getCardNumberDetails("3782");
// { code: "Amex", displayName: "American Express", lengths: [15], cvvLength: 4 }
```

Use `cvvLength` to set the length of your CVV input. The details are read-only.

### `getCardDetailsByType(type)`

Returns the same details for a card code, or `null`.

```js
getCardDetailsByType("Visa");
// { code: "Visa", displayName: "Visa", lengths: [13, 16, 19], cvvLength: 3 }
```

### `formatCardNumberValue(value)`

Returns the number with spaces in the right places. Amex is grouped 4-6-5, and other cards in fours.

```js
formatCardNumberValue("4111111111111111"); // "4111 1111 1111 1111"
formatCardNumberValue("378282246310005");  // "3782 822463 10005"
```

### `formatCardNumber(event, value, position?)`

Formats an input while the user types and keeps the caret in place, even when they edit the middle of the number. Use a `type="text"` input, because browsers do not support caret positions on `type="number"`.

```html
<input id="card" type="text" inputmode="numeric" autocomplete="cc-number" />
```

```js
document.querySelector("#card").addEventListener("input", (event) => {
  const { value, selectionStart } = event.target;
  formatCardNumber(event, value, selectionStart);
});
// 4111111111111111 -> 4111 1111 1111 1111
// 378282246310005  -> 3782 822463 10005
```

### Deprecated

| Function | Use instead |
| --- | --- |
| `getCardDetailsByDetails(type)` | `getCardDetailsByType(type)` |
| `getCardDefaultImageByDetails(type)` | Nothing. The package has no card images, so it always returns `""`. |

## React

```jsx
import { useState } from "react";
import { formatCardNumber, validateCardNumber } from "js-card-validation";

export function CardNumberInput() {
  const [number, setNumber] = useState("");
  const { valid, reason } = validateCardNumber(number);

  const handleChange = (event) => {
    formatCardNumber(event, event.target.value, event.target.selectionStart);
    setNumber(event.target.value);
  };

  return (
    <label>
      Card number
      <input value={number} onChange={handleChange} inputMode="numeric" autoComplete="cc-number" />
      {valid ? "Valid" : reason}
    </label>
  );
}
```

## Vue

```vue
<script setup>
import { computed, ref } from "vue";
import { formatCardNumber, validateCardNumber } from "js-card-validation";

const number = ref("");
const result = computed(() => validateCardNumber(number.value));

function handleInput(event) {
  formatCardNumber(event, event.target.value, event.target.selectionStart);
  number.value = event.target.value;
}
</script>

<template>
  <label>
    Card number
    <input :value="number" @input="handleInput" inputmode="numeric" autocomplete="cc-number" />
    {{ result.valid ? "Valid" : result.reason }}
  </label>
</template>
```

## React Hook Form, Zod and Yup

The functions take plain strings and return plain values, so they work with any form or schema library. All the examples below share these messages. Change them to suit your form.

```js
// messages.js
export const messages = {
  empty: "Enter your card number",
  "invalid-characters": "Use digits only",
  "unknown-type": "We do not accept this card",
  "type-mismatch": "This is a different type of card",
  length: "The card number is not the right length",
  checksum: "Check the card number for a typing mistake",
};
```

### React Hook Form

Use `mode: "onTouched"`, so the first error appears when the user leaves the field and not while they are still typing.

```jsx
import { useForm } from "react-hook-form";
import { formatCardNumber, getCardNumberDetails, isValidCvv, isValidExpiry, validateCardNumber } from "js-card-validation";
import { messages } from "./messages";

export function PaymentForm({ onPay }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ mode: "onTouched" });

  const number = register("number", {
    validate: (value) => {
      const { valid, reason } = validateCardNumber(value);
      return valid || messages[reason];
    },
  });

  return (
    <form onSubmit={handleSubmit(onPay)}>
      <label>
        Card number
        <input
          {...number}
          onChange={(event) => {
            formatCardNumber(event, event.target.value, event.target.selectionStart);
            return number.onChange(event);
          }}
          inputMode="numeric"
          autoComplete="cc-number"
        />
      </label>
      <p role="alert">{errors.number?.message}</p>

      <label>
        Expiry date (MM/YY)
        <input
          {...register("expiry", {
            validate: (value) => {
              const [month, year] = value.split("/");
              return isValidExpiry(month, year) || "Check the expiry date";
            },
          })}
          autoComplete="cc-exp"
        />
      </label>
      <p role="alert">{errors.expiry?.message}</p>

      <label>
        CVV
        <input
          {...register("cvv", {
            validate: (value, { number }) =>
              isValidCvv(value, getCardNumberDetails(number)?.code) || "Check the security code",
          })}
          inputMode="numeric"
          autoComplete="cc-csc"
        />
      </label>
      <p role="alert">{errors.cvv?.message}</p>

      <button>Pay</button>
    </form>
  );
}
```

### Zod

```js
import { z } from "zod";
import { getCardNumberDetails, isValidCvv, isValidExpiry, validateCardNumber } from "js-card-validation";
import { messages } from "./messages";

export const cardSchema = z
  .object({
    number: z.string().superRefine((value, context) => {
      const { valid, reason } = validateCardNumber(value);
      if (!valid) context.addIssue({ code: "custom", message: messages[reason] });
    }),
    expiry: z.string().refine((value) => {
      const [month, year] = value.split("/");
      return isValidExpiry(month, year);
    }, "Check the expiry date"),
    cvv: z.string(),
  })
  .refine(({ number, cvv }) => isValidCvv(cvv, getCardNumberDetails(number)?.code), {
    path: ["cvv"],
    message: "Check the security code",
  });
```

### Yup

```js
import * as yup from "yup";
import { getCardNumberDetails, isValidCvv, isValidExpiry, validateCardNumber } from "js-card-validation";
import { messages } from "./messages";

export const cardSchema = yup.object({
  number: yup.string().defined().test("card-number", (value, context) => {
    const { valid, reason } = validateCardNumber(value);
    return valid || context.createError({ message: messages[reason] });
  }),
  expiry: yup.string().defined().test("expiry", "Check the expiry date", (value) => {
    const [month, year] = value.split("/");
    return isValidExpiry(month, year);
  }),
  cvv: yup.string().defined().test("cvv", "Check the security code", (value, context) =>
    isValidCvv(value, getCardNumberDetails(context.parent.number)?.code)),
});
```

### Using a schema with React Hook Form

Install `@hookform/resolvers`, pass the schema to `useForm`, and leave out the `validate` options. Keep the `onChange` that formats the number.

```js
import { zodResolver } from "@hookform/resolvers/zod"; // or yupResolver from "@hookform/resolvers/yup"
import { cardSchema } from "./card-schema";

const form = useForm({
  mode: "onTouched",
  defaultValues: { number: "", expiry: "", cvv: "" },
  resolver: zodResolver(cardSchema),
});
```

## Upgrading from version 1

Version 2 is stricter: it checks the checksum and the card type, so some numbers that used to pass are now rejected. The [changelog](https://github.com/naseef0/js-card-validation/blob/main/CHANGELOG.md) lists every change.

## Development

```sh
git clone https://github.com/naseef0/js-card-validation.git
cd js-card-validation
npm install
npm test
```

| Command | What it does |
| --- | --- |
| `npm test` | Builds the package and runs the unit tests |
| `npm run test:browser` | Tests typing in Chromium, Firefox and WebKit. Run `npx playwright install` once first. |
| `npm run demo` | Serves the demo at http://127.0.0.1:8000 |

The library is one file, [main.js](https://github.com/naseef0/js-card-validation/blob/main/main.js). Pull requests are welcome. Please add a test for anything you change.

## License

[MIT](https://github.com/naseef0/js-card-validation/blob/main/LICENSE)
