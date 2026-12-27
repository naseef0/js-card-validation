# js-card-validation

JavaScript credit card validation for Node.js 18+ and browsers. No dependencies, and TypeScript types are included.

**[Try the live demo](https://naseef0.github.io/js-card-validation/)**

- Validate credit and debit card numbers with the Luhn checksum
- Detect the card type while the user types: Visa, MasterCard, Amex, Discover, Diners Club, JCB, UnionPay, Maestro and RuPay
- Check CVV codes and expiry dates
- Format card number inputs without moving the caret

```sh
npm install js-card-validation
```

```js
import { isValidCardNumber, getCardNumberDetails } from "js-card-validation";
// or: const { isValidCardNumber, getCardNumberDetails } = require("js-card-validation");

isValidCardNumber("4111 1111 1111 1111");         // true
isValidCardNumber("4111 1111 1111 1112");         // false (bad checksum)
isValidCardNumber("4111 1111 1111 1111", "Amex"); // false (it is a Visa)

getCardNumberDetails("3782");
// { code: "Amex", displayName: "American Express", lengths: [15], cvvLength: 4 }
```

Check the rest of a card form, or show a useful error message:

```js
import { validateCardNumber, isValidCvv, isValidExpiry, formatCardNumberValue } from "js-card-validation";

validateCardNumber("4111 1111 1111 1112"); // { valid: false, reason: "checksum" }
isValidCvv("1234", "Amex");                // true
isValidExpiry("01", "20");                 // false (expired)
formatCardNumberValue("378282246310005");  // "3782 822463 10005"
```

Pass card numbers and security codes as strings. Spaces and dashes in card numbers are ignored.

## Supported cards

| Code | Lengths | CVV length |
| --- | --- | --- |
| `Visa` | 13, 16, 19 | 3 |
| `MasterCard` | 16 | 3 |
| `Amex` | 15 | 4 |
| `Discover` | 16, 19 | 3 |
| `Diners` | 14, 16, 19 | 3 |
| `JCB` | 16–19 | 3 |
| `UnionPay` | 16–19 | 3 |
| `Maestro` | 12–19 | 3 |
| `RuPay` | 16 | 3 |

Some card ranges are shared between networks. Numbers starting with 62 are reported as UnionPay, including those that also run on Discover. UnionPay numbers are not checked with the Luhn checksum, because some genuine cards do not follow it.

## API

| Function | Result |
| --- | --- |
| `isValidCardNumber(cardNumber, type?)` | `true` if the card type is supported and the length and Luhn checksum are correct. With `type`, the number must also belong to that card type. |
| `validateCardNumber(cardNumber, type?)` | Same rules, but returns `{ valid, reason }`. See [reasons](#reasons). |
| `isValidCvv(cvv, type?)` | `true` if the security code has the right number of digits. Without `type`, 3 or 4 digits are accepted. |
| `isValidExpiry(month, year, now?)` | `true` if the date has not passed and is at most 20 years ahead. The year can have 2 or 4 digits. Cards are valid until the end of the month. |
| `isValidCardLength(cardNumber)` | `true` if the length is right for the card type. Unrecognised cards must have 16 digits. |
| `getCardNumberDetails(cardNumber)` | Card details for a full or partial number, or `null`. |
| `getCardDetailsByType(type)` | Card details for a code such as `"Visa"`, or `null`. |
| `formatCardNumber(event, value, position?)` | Formats an input while the user types and keeps the caret in place. |
| `formatCardNumberValue(value)` | Returns the formatted number as a string. Useful in React or on a server. |
| `getCardDetailsByDetails(type)` | Deprecated. Renamed to `getCardDetailsByType`. |
| `getCardDefaultImageByDetails(type)` | Deprecated. The package has no card images, so it always returns `""`. |

### Reasons

`validateCardNumber` returns `reason: null` for a valid number. Otherwise it is one of:

| Reason | Meaning |
| --- | --- |
| `empty` | Nothing was entered |
| `invalid-characters` | Something other than digits, spaces and dashes |
| `unknown-type` | Not a supported card |
| `type-mismatch` | Not the card type you passed |
| `length` | Too short or too long for the card type |
| `checksum` | Probably a typing mistake |

### Formatting an input

Use a `type="text"` input. Browsers do not support caret positions on `type="number"`.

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

### React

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

### Vue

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

A valid number only means it is well formed. It does not mean the card exists or can be charged.

See [CHANGELOG.md](https://github.com/naseef0/js-card-validation/blob/main/CHANGELOG.md) before upgrading from version 1.

## License

MIT
