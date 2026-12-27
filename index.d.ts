export type CardType = "Visa" | "MasterCard" | "Amex" | "Discover" | "Diners" | "JCB" | "UnionPay" | "Maestro" | "RuPay";

export type InvalidReason =
  | "empty"
  | "invalid-characters"
  | "unknown-type"
  | "type-mismatch"
  | "length"
  | "checksum";

export type ValidationResult =
  | { valid: true; reason: null }
  | { valid: false; reason: InvalidReason };

export interface CardDetails {
  readonly code: CardType;
  readonly displayName: string;
  readonly lengths: readonly number[];
  readonly cvvLength: number;
}

/** Get card details from a full or partial card number, or null when it is not recognised. */
export function getCardNumberDetails(cardNumber: string | null | undefined): CardDetails | null;

/** Get card details from a card type code, or null when it is not supported. */
export function getCardDetailsByType(cardType: CardType): CardDetails;
export function getCardDetailsByType(cardType: string | null | undefined): CardDetails | null;

/** @deprecated Renamed to getCardDetailsByType. */
export const getCardDetailsByDetails: typeof getCardDetailsByType;

/** Validate a card number and explain why it failed. With `type`, the number must also be of that type. */
export function validateCardNumber(cardNumber: string | null | undefined, type?: string | null): ValidationResult;

/** Same rules as validateCardNumber, as a boolean. */
export function isValidCardNumber(cardNumber: string | null | undefined, type?: string | null): boolean;

/** Check that the length is right for the card type (16 digits when it is not recognised). */
export function isValidCardLength(cardNumber: string | null | undefined): boolean;

/** Check the number of digits in a security code. Without `type`, 3 or 4 digits are accepted. */
export function isValidCvv(cvv: string | null | undefined, type?: string | null): boolean;

/** Check that an expiry date is real, has not passed and is at most 20 years ahead. */
export function isValidExpiry(
  month: string | number | null | undefined,
  year: string | number | null | undefined,
  now?: Date,
): boolean;

/** Format a card number for display. */
export function formatCardNumberValue(value: string | null | undefined): string;

/** Format the card number in an input while the user types, keeping the caret in place. */
export function formatCardNumber(e: { readonly target: unknown }, value: string, position?: number | null): void;

/** @deprecated The package does not ship card images. Always returns "". */
export function getCardDefaultImageByDetails(cardType?: string | null): string;
