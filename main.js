/**
 * Card Validation Library
 *
 * @author Naseef O
 */

/**
 * Supported cards.
 * `pattern` matches the leading digits, so a card is recognised while it is being typed.
 * The first match wins: RuPay comes before Discover because it owns part of the 65 range.
 */
const cards = [
  {
    pattern: /^4/,
    details: { code: "Visa", displayName: "Visa", lengths: [13, 16, 19], cvvLength: 3 },
  },
  {
    // 51-55 and 2221-2720
    pattern: /^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/,
    details: { code: "MasterCard", displayName: "MasterCard", lengths: [16], cvvLength: 3 },
  },
  {
    pattern: /^3[47]/,
    details: { code: "Amex", displayName: "American Express", lengths: [15], cvvLength: 4 },
  },
  {
    // 508500-508999, 606985-607984, 608001-608500, 652150-653149 and 817200-820199
    pattern: /^(508[5-9]|606(98[5-9]|99)|607([0-8]|9[0-7]|98[0-4])|608(00[1-9]|0[1-9]|[1-4]|500)|652(1[5-9]|[2-9])|653(0|1[0-4])|817[2-9]|81[89]|820[01])/,
    details: { code: "RuPay", displayName: "RuPay", lengths: [16], cvvLength: 3 },
  },
  {
    // 6011, 644-649 and 65
    pattern: /^(6011|64[4-9]|65)/,
    details: { code: "Discover", displayName: "Discover", lengths: [16, 19], cvvLength: 3 },
  },
  {
    // 300-305, 36, 38 and 39
    pattern: /^3(0[0-5]|[689])/,
    details: { code: "Diners", displayName: "Diners Club", lengths: [14, 16, 19], cvvLength: 3 },
  },
  {
    // 3528-3589
    pattern: /^35(2[89]|[3-8])/,
    details: { code: "JCB", displayName: "JCB", lengths: [16, 17, 18, 19], cvvLength: 3 },
  },
  {
    // 62 and 8100-8171
    pattern: /^(62|81[0-6]|817[01])/,
    details: { code: "UnionPay", displayName: "UnionPay", lengths: [16, 17, 18, 19], cvvLength: 3 },
    // Some genuine UnionPay cards do not have a Luhn check digit.
    skipLuhn: true,
  },
  {
    pattern: /^(5018|5020|5038|5893|6304|6759|676[1-3])/,
    details: { code: "Maestro", displayName: "Maestro", lengths: [12, 13, 14, 15, 16, 17, 18, 19], cvvLength: 3 },
  },
];

// Callers receive these objects, so make sure they cannot change how validation works.
cards.forEach(({ details }) => {
  Object.freeze(details.lengths);
  Object.freeze(details);
});

/** Length accepted when the card type is not recognised. */
const DEFAULT_LENGTH = 16;

/** Remove the spaces and dashes people use to group card numbers. */
const normalize = (cardNumber) => String(cardNumber ?? "").replace(/[\s-]/g, "");

const passesLuhn = (digits) => {
  let sum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
};

const findCard = (number) => cards.find(({ pattern }) => pattern.test(number));

/**
 * Get card details from a full or partial card number.
 *
 * @param {string} cardNumber
 * @returns {object|null} null when the card type is not recognised
 */
const getCardNumberDetails = (cardNumber) => findCard(normalize(cardNumber))?.details ?? null;

/**
 * Get card details from a card type code, e.g. "Visa".
 *
 * @param {string} cardType
 * @returns {object|null} null when the card type is not supported
 */
const getCardDetailsByType = (cardType) =>
  cards.find(({ details }) => details.code === cardType)?.details ?? null;

/** @deprecated Renamed to getCardDetailsByType. */
const getCardDetailsByDetails = getCardDetailsByType;

/**
 * @deprecated The package does not ship card images. Always returns "".
 * @returns {string}
 */
const getCardDefaultImageByDetails = () => "";

/**
 * Check that the length is right for the card type.
 * Unrecognised card types must have 16 digits.
 *
 * @param {string} cardNumber
 * @returns {boolean}
 */
const isValidCardLength = (cardNumber) => {
  const number = normalize(cardNumber);
  if (!/^\d+$/.test(number)) return false;
  const lengths = getCardNumberDetails(number)?.lengths ?? [DEFAULT_LENGTH];
  return lengths.includes(number.length);
};

/**
 * Validate a card number and explain why it failed.
 *
 * @param {string} cardNumber
 * @param {string} [type] when given, the number must also belong to this card type
 * @returns {{ valid: boolean, reason: string|null }} reason is null when valid, otherwise
 * "empty", "invalid-characters", "unknown-type", "type-mismatch", "length" or "checksum"
 */
const validateCardNumber = (cardNumber, type) => {
  const fail = (reason) => ({ valid: false, reason });
  const number = normalize(cardNumber);
  if (!number) return fail("empty");
  if (!/^\d+$/.test(number)) return fail("invalid-characters");

  const card = findCard(number);
  if (!card) return fail("unknown-type");
  if (type !== undefined && card.details.code !== type) return fail("type-mismatch");
  if (!card.details.lengths.includes(number.length)) return fail("length");
  if (!card.skipLuhn && !passesLuhn(number)) return fail("checksum");
  return { valid: true, reason: null };
};

/**
 * Check that a card number is valid. See validateCardNumber for the rules.
 *
 * @param {string} cardNumber
 * @param {string} [type] when given, the number must also belong to this card type
 * @returns {boolean}
 */
const isValidCardNumber = (cardNumber, type) => validateCardNumber(cardNumber, type).valid;

/**
 * Check that a security code has the right number of digits.
 *
 * @param {string} cvv
 * @param {string} [type] card type code; without it, 3 or 4 digits are accepted
 * @returns {boolean}
 */
const isValidCvv = (cvv, type) => {
  const value = String(cvv ?? "").trim();
  if (!/^\d{3,4}$/.test(value)) return false;
  return type === undefined || getCardDetailsByType(type)?.cvvLength === value.length;
};

/** Cards are not issued this far ahead, so a later year is a typing mistake. */
const MAX_YEARS_AHEAD = 20;

/**
 * Check that an expiry date is real and has not passed.
 * A card is valid until the end of its expiry month, in local time.
 *
 * @param {string|number} month 1-12
 * @param {string|number} year two or four digits
 * @param {Date} [now] date to compare with; defaults to today
 * @returns {boolean}
 */
const isValidExpiry = (month, year, now = new Date()) => {
  const monthText = String(month ?? "").trim();
  const yearText = String(year ?? "").trim();
  if (!/^(0?[1-9]|1[0-2])$/.test(monthText) || !/^(\d{2}|\d{4})$/.test(yearText)) return false;

  const fullYear = Number(yearText) + (yearText.length === 2 ? 2000 : 0);
  const monthsLeft = (fullYear - now.getFullYear()) * 12 + Number(monthText) - (now.getMonth() + 1);
  return monthsLeft >= 0 && monthsLeft <= MAX_YEARS_AHEAD * 12;
};

/** Group digits as 4-6-5 for Amex and in fours for every other card. */
const groupDigits = (digits, isAmex) => {
  const groups = isAmex
    ? [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10)]
    : digits.match(/.{1,4}/g) ?? [];
  return groups.filter(Boolean).join(" ");
};

const onlyDigits = (value) => String(value ?? "").replace(/\D/g, "");
const isAmexNumber = (digits) => getCardNumberDetails(digits)?.code === "Amex";

/**
 * Format a card number for display.
 *
 * @param {string} value
 * @returns {string}
 */
const formatCardNumberValue = (value) => {
  const digits = onlyDigits(value);
  return groupDigits(digits, isAmexNumber(digits));
};

/**
 * Format the card number in an input while the user types, keeping the caret in place.
 *
 * @param {{ target: HTMLInputElement }} e the input event
 * @param {string} value current input value
 * @param {number} [position] caret position in `value`; defaults to the end
 */
const formatCardNumber = (e, value, position) => {
  const digits = onlyDigits(value);
  const digitsBeforeCaret = onlyDigits(value.slice(0, position ?? value.length));

  const element = e.target;
  element.value = formatCardNumberValue(digits);
  // Setting the value moves the caret to the end, so only restore it when it was elsewhere.
  if (digitsBeforeCaret.length < digits.length) {
    element.selectionEnd = groupDigits(digitsBeforeCaret, isAmexNumber(digits)).length;
  }
};

export {
  getCardNumberDetails,
  getCardDetailsByType,
  validateCardNumber,
  isValidCardNumber,
  isValidCardLength,
  isValidCvv,
  isValidExpiry,
  formatCardNumber,
  formatCardNumberValue,
  getCardDetailsByDetails,
  getCardDefaultImageByDetails,
};
