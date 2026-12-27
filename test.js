import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
// Self-references by package name, so the published "exports" map is what gets tested.
import * as esm from "js-card-validation";

const cjs = createRequire(import.meta.url)("js-card-validation");

const samples = {
  Visa: ["4111111111111111", "4012888888881881", "4222222222222", "4000000000000000006"],
  MasterCard: ["5555555555554444", "2221000000000009", "2720990000000007", "2223003122003222"],
  Amex: ["378282246310005", "341111111111111"],
  Discover: ["6011111111111117", "6445644564456445", "6500000000000002"],
  Diners: ["36227206271667", "30569309025904", "38520000023237"],
  JCB: ["3530111333300000", "3566002020360505"],
  UnionPay: ["6200000000000005", "6222021234567890123"],
  Maestro: ["6759649826438453", "6304000000000000"],
  RuPay: ["6521500000000006", "5085000000000007"],
};

test("CommonJS and ES module builds export the same API", () => {
  assert.deepEqual(Object.keys(cjs).sort(), Object.keys(esm).sort());
});

for (const [name, lib] of Object.entries({ esm, cjs })) {
  test(`${name}: recognises and validates every supported card`, () => {
    for (const [type, numbers] of Object.entries(samples)) {
      assert.equal(lib.getCardDetailsByType(type).code, type);
      for (const number of numbers) {
        assert.equal(lib.getCardNumberDetails(number)?.code, type, number);
        assert.equal(lib.isValidCardLength(number), true, number);
        assert.equal(lib.isValidCardNumber(number), true, number);
        assert.equal(lib.isValidCardNumber(number, type), true, number);
      }
    }
  });
}

const {
  getCardNumberDetails, getCardDetailsByType, getCardDetailsByDetails, getCardDefaultImageByDetails,
  validateCardNumber, isValidCardNumber, isValidCardLength, isValidCvv, isValidExpiry,
  formatCardNumber, formatCardNumberValue,
} = esm;

test("rejects invalid card numbers", () => {
  assert.equal(isValidCardNumber("4111111111111112"), false, "checksum");
  assert.equal(isValidCardNumber("4111111111111111", "MasterCard"), false, "other type");
  assert.equal(isValidCardNumber("4111111111111111", "Nope"), false, "unknown type");
  assert.equal(isValidCardNumber("4111111111111111", "constructor"), false);
  assert.equal(isValidCardNumber("4abcdefghijklmno"), false, "letters");
  assert.equal(isValidCardNumber("411111111111"), false, "length");
  assert.equal(isValidCardNumber("0000000000000000"), false, "unknown card");
  for (const empty of ["", null, undefined]) assert.equal(isValidCardNumber(empty), false);
});

test("accepts spaces and dashes", () => {
  assert.equal(isValidCardNumber("4111 1111 1111 1111", "Visa"), true);
  assert.equal(isValidCardNumber("3782-822463-10005", "Amex"), true);
});

test("recognises range boundaries and partial numbers", () => {
  const code = (number) => getCardNumberDetails(number)?.code ?? null;
  const expected = {
    2220: null, 2221: "MasterCard", 2720: "MasterCard", 2721: null, 50: null, 51: "MasterCard", 56: null,
    62: "UnionPay", 622126: "UnionPay", 8171: "UnionPay", 8172: "RuPay", 8201: "RuPay", 8202: null,
    5084: null, 5085: "RuPay", 606984: null, 606985: "RuPay", 607984: "RuPay", 607985: null,
    608000: null, 608001: "RuPay", 608500: "RuPay", 608501: null,
    652149: "Discover", 652150: "RuPay", 653149: "RuPay", 653150: "Discover",
    6760: null, 6761: "Maestro", 6763: "Maestro", 6764: null, 643: null, 644: "Discover",
    300: "Diners", 305: "Diners", 306: null, 3527: null, 3528: "JCB", 3589: "JCB", 3590: null,
  };
  for (const [prefix, type] of Object.entries(expected)) assert.equal(code(prefix), type, prefix);
});

test("checks length by card type, defaulting to 16", () => {
  assert.equal(isValidCardLength("3782822463100051"), false, "16-digit Amex");
  assert.equal(isValidCardLength("9999999999999999"), true);
  assert.equal(isValidCardLength("999999999999999"), false);
  assert.equal(isValidCardLength("abcdefghijklmnop"), false);
  assert.equal(isValidCardLength(null), false);
});

test("returns null or an empty string when there is nothing to return", () => {
  assert.equal(getCardNumberDetails(""), null);
  assert.equal(getCardDetailsByType("Nope"), null);
  assert.equal(getCardDetailsByType("constructor"), null);
  assert.equal(getCardDefaultImageByDetails("Visa"), "");
});

test("formats input and keeps the caret in place", () => {
  const format = (value, position) => {
    const target = {};
    formatCardNumber({ target }, value, position);
    return [target.value, target.selectionEnd];
  };
  assert.deepEqual(format("4111111111111111", 16), ["4111 1111 1111 1111", undefined]);
  assert.deepEqual(format("378282246310005", 15), ["3782 822463 10005", undefined]);
  assert.deepEqual(format("4111x1", 6), ["4111 1", undefined]);
  assert.deepEqual(format("41112 1111", 5), ["4111 2111 1", 6]);
  assert.deepEqual(format("4111 1111", 0), ["4111 1111", 0]);
  assert.deepEqual(format("4111 1111"), ["4111 1111", undefined]);
  assert.deepEqual(format("4111 1111", null), ["4111 1111", undefined]);
  assert.deepEqual(format("", 0), ["", undefined]);
});

test("explains why a card number is invalid", () => {
  const reason = (...args) => validateCardNumber(...args).reason;
  assert.deepEqual(validateCardNumber("4111111111111111"), { valid: true, reason: null });
  assert.deepEqual(validateCardNumber(""), { valid: false, reason: "empty" });
  assert.equal(reason("4111x"), "invalid-characters");
  assert.equal(reason("9999999999999999"), "unknown-type");
  assert.equal(reason("4111111111111111", "Amex"), "type-mismatch");
  assert.equal(reason("4111"), "length");
  assert.equal(reason("4111111111111112"), "checksum");
  assert.equal(reason("6200000000000000"), null, "UnionPay skips the checksum");
});

test("checks security codes", () => {
  for (const [cvv, type, expected] of [
    ["123", "Visa", true], ["1234", "Visa", false], ["1234", "Amex", true], ["123", "Amex", false],
    ["123", undefined, true], ["1234", undefined, true], ["012", "Visa", true],
    ["12", undefined, false], ["12345", undefined, false], ["12a", undefined, false],
    ["123", "Nope", false], ["", "Visa", false], [null, "Visa", false],
  ]) assert.equal(isValidCvv(cvv, type), expected, `${cvv} ${type}`);
});

test("checks expiry dates", () => {
  const now = new Date(2026, 11, 31, 23, 59);
  for (const [month, year, expected] of [
    ["12", "26", true], [12, 2026, true], ["11", "26", false], ["1", "27", true], ["01", "2027", true],
    ["12", "2046", true], ["1", "2047", false], ["12", "99", false],
    ["0", "27", false], ["13", "27", false], ["1", "7", false], ["1", "202", false],
    ["1.5", "27", false], ["", "", false], [null, null, false],
  ]) assert.equal(isValidExpiry(month, year, now), expected, `${month}/${year}`);
  assert.equal(isValidExpiry(1, new Date().getFullYear() + 1), true, "defaults to today");
});

test("card details cannot be changed", () => {
  const details = getCardNumberDetails("4");
  assert.throws(() => { details.cvvLength = 9; }, TypeError);
  assert.throws(() => details.lengths.push(1), TypeError);
});

test("formats plain values", () => {
  assert.equal(formatCardNumberValue("4111-1111 11111111"), "4111 1111 1111 1111");
  assert.equal(formatCardNumberValue("378282246310005"), "3782 822463 10005");
  assert.equal(formatCardNumberValue(null), "");
});

test("keeps the old name working", () => {
  assert.equal(getCardDetailsByDetails, getCardDetailsByType);
});
