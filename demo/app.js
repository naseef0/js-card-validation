import {
  formatCardNumber,
  formatCardNumberValue,
  getCardDetailsByType,
  getCardNumberDetails,
  isValidCvv,
  isValidExpiry,
  validateCardNumber,
} from "../main.js";
import amex from "./logos/amex.svg";
import diners from "./logos/diners.svg";
import discover from "./logos/discover.svg";
import jcb from "./logos/jcb.svg";
import maestro from "./logos/maestro.svg";
import mastercard from "./logos/mastercard.svg";
import unionpay from "./logos/unionpay.svg";
import visa from "./logos/visa.svg";

// Cards without a logo here, such as RuPay, show their name instead.
const logos = {
  Visa: visa,
  MasterCard: mastercard,
  Amex: amex,
  Discover: discover,
  Diners: diners,
  JCB: jcb,
  UnionPay: unionpay,
  Maestro: maestro,
};

const samples = {
  Visa: "4111111111111111",
  MasterCard: "5555555555554444",
  Amex: "378282246310005",
  RuPay: "6521500000000006",
  Discover: "6011111111111117",
  Diners: "36227206271667",
  JCB: "3530111333300000",
  UnionPay: "6200000000000005",
  Maestro: "6759649826438453",
};

const $ = (id) => document.getElementById(id);
const number = $("number");
const expiry = $("expiry");
const cvv = $("cvv");
const digitsOf = (value) => value.replace(/\D/g, "");

const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};

/** Fields checked with the Validate button. Unfinished entries in these are errors, not hints. */
const checked = new Set();

/** Show a message under a field and mark the field as valid, invalid or neither. */
const show = (id, text, result = "") => {
  const state = result || (checked.has(id) ? "invalid" : "");
  const message = $(`${id}-message`);
  if (message.textContent !== text) message.textContent = text;
  $(`${id}-field`).className = `field ${state}`;
  $(id).setAttribute("aria-invalid", String(state === "invalid"));
};

const listLengths = (lengths) =>
  lengths.length === 1 ? `${lengths[0]}` : `${lengths.slice(0, -1).join(", ")} or ${lengths.at(-1)}`;

/** Most cards have 16 digits, but Diners Club cards usually have 14. */
const usualLength = (details) => {
  const lengths = details?.lengths ?? [16];
  return lengths.includes(16) && details?.code !== "Diners" ? 16 : lengths[0];
};

const describeNumber = () => {
  const details = getCardNumberDetails(number.value);
  const length = digitsOf(number.value).length;
  const result = validateCardNumber(number.value);
  const { valid } = result;
  // A 16-digit Visa number passes through 13 digits, which is also a valid length.
  const unfinished = result.reason === "checksum" && length < usualLength(details);
  const reason = unfinished ? "unfinished" : result.reason;

  if (valid) return [`Valid ${details.displayName} number`, "valid"];
  if (reason === "empty") return ["Type a number or pick a test number"];
  if (reason === "checksum") return ["Checksum does not match. One of the digits is wrong.", "invalid"];
  if (reason === "unfinished" || reason === "length") {
    const text = `${details.displayName} numbers have ${listLengths(details.lengths)} digits. This has ${length}.`;
    return [text, length > details.lengths.at(-1) ? "invalid" : ""];
  }
  // A few leading digits may not be enough to recognise the card yet.
  return length < 6 ? ["Keep typing to recognise the card"] : ["Not a supported card type", "invalid"];
};

const describeExpiry = () => {
  const [month, year] = expiry.value.split("/");
  if (!expiry.value) return ["Enter the month and year"];
  if (expiry.value.length < 5) return ["Enter the date as MM/YY"];
  if (isValidExpiry(month, year)) return ["Valid expiry date", "valid"];
  if (Number(month) < 1 || Number(month) > 12) return ["The month must be from 01 to 12", "invalid"];
  const inFuture = 2000 + Number(year) > new Date().getFullYear();
  return [inFuture ? "Too far in the future. Check the year." : "This date has passed", "invalid"];
};

const describeCvv = () => {
  const details = getCardNumberDetails(number.value);
  if (!cvv.value) return [details ? `Enter ${details.cvvLength} digits` : "Enter 3 or 4 digits"];
  if (isValidCvv(cvv.value, details?.code)) return ["Valid length", "valid"];
  const expected = details ? `${details.displayName} codes have ${details.cvvLength} digits` : "Codes have 3 or 4 digits";
  return [expected, cvv.value.length > (details?.cvvLength ?? 4) ? "invalid" : ""];
};

/** The number as printed on the card, with dots for digits still to come. */
let printed = "";
const printNumber = (digits, details) => {
  const lengths = details?.lengths ?? [16];
  const usual = usualLength(details);
  const slots = digits.length <= usual ? usual : lengths.find((n) => n >= digits.length) ?? digits.length;
  let position = 0;
  const characters = [...formatCardNumberValue(digits.padEnd(slots, "0"))].map((character) => {
    if (character === " ") return element("span", " ");
    const index = position;
    position += 1;
    if (index >= digits.length) return element("span", "•", "empty");
    return element("span", digits[index], printed[index] === digits[index] ? "" : "new");
  });
  printed = digits;
  $("card-number").replaceChildren(...characters);
  $("card-number").classList.toggle("long", characters.length > 19);
};

const showChecksum = (digits, details, numberState = "") => {
  const list = $("digits");
  let sum = 0;
  while (list.childElementCount > digits.length) list.lastElementChild.remove();
  [...digits].forEach((digit, index) => {
    const doubled = (digits.length - index) % 2 === 0;
    let counted = Number(digit) * (doubled ? 2 : 1);
    if (counted > 9) counted -= 9;
    sum += counted;
    let item = list.children[index];
    if (!item) {
      item = element("li");
      item.append(element("span", "", "digit"), element("span", "", "counted"));
      list.append(item);
    }
    item.className = doubled ? "doubled" : "";
    item.children[0].textContent = digit;
    item.children[1].textContent = counted;
  });

  const passes = sum % 10 === 0;
  const skipped = details?.code === "UnionPay";
  $("sum").className = `sum ${skipped ? "" : numberState}`;
  if (!digits) $("sum").textContent = "Type a card number to see it add up";
  else if (skipped) $("sum").textContent = `Total ${sum}. Not checked for UnionPay.`;
  else $("sum").textContent = `Total ${sum}, ${passes ? "a multiple of 10" : "not a multiple of 10"}`;
};

/** Mark up code without a syntax highlighting library. */
const token = /(\/\/.*|\/\*[\s\S]*?\*\/)|("[^"]*")|\b(import|from|export|function|const|return|setup)\b|\b([A-Za-z]\w*)(?=\()/g;
const highlight = (code, text) => {
  const parts = [];
  let end = 0;
  for (const match of text.matchAll(token)) {
    parts.push(text.slice(end, match.index));
    const kind = ["comment", "string", "keyword", "call"][match.slice(1).findIndex(Boolean)];
    parts.push(element("span", match[0], `t-${kind}`));
    end = match.index + match[0].length;
  }
  code.replaceChildren(...parts, text.slice(end));
};

const showSnippet = () => {
  const value = number.value || "4111 1111 1111 1111";
  const { valid, reason } = validateCardNumber(value);
  const details = getCardNumberDetails(value);
  const output = details
    ? `{
//   code: "${details.code}",
//   displayName: "${details.displayName}",
//   lengths: [${details.lengths.join(", ")}],
//   cvvLength: ${details.cvvLength}
// }`
    : "null";
  highlight($("snippet"), `import {
  validateCardNumber,
  getCardNumberDetails,
  isValidExpiry,
  isValidCvv,
} from "js-card-validation";

validateCardNumber("${value}");
// { valid: ${valid}, reason: ${JSON.stringify(reason)} }

getCardNumberDetails("${value}");
// ${output}

isValidExpiry("12", "20"); // false
isValidCvv("1234", "Amex"); // true`);
};

let brand;
const showBrand = (details) => {
  if (brand === details?.code) return;
  brand = details?.code;
  const logo = logos[brand];
  if (!logo) {
    $("card-type").textContent = details?.displayName ?? "";
    return;
  }
  const image = element("img");
  image.src = logo;
  image.alt = details.displayName;
  $("card-type").replaceChildren(image);
};

const update = () => {
  $("result").textContent = "";
  const digits = digitsOf(number.value);
  const details = getCardNumberDetails(digits);
  showBrand(details);
  $("card-expiry").textContent = expiry.value || "MM/YY";
  $("card-cvv").textContent = cvv.value || "•••";
  printNumber(digits, details);
  show("number", ...describeNumber());
  show("expiry", ...describeExpiry());
  show("cvv", ...describeCvv());
  showChecksum(digits, details, describeNumber()[1]);
  showSnippet();
  for (const button of $("samples").children) {
    button.setAttribute("aria-pressed", String(samples[button.dataset.type] === digits));
  }
};

const useSample = (type) => {
  checked.clear();
  number.value = formatCardNumberValue(samples[type]);
  expiry.value = `12/${String(new Date().getFullYear() + 3).slice(-2)}`;
  cvv.value = "1234".slice(0, getCardDetailsByType(type).cvvLength);
  update();
};

for (const type of Object.keys(samples)) {
  const button = element("button", getCardDetailsByType(type).displayName);
  button.type = "button";
  button.dataset.type = type;
  button.addEventListener("click", () => useSample(type));
  $("samples").append(button);
}

// Go back to hints while a field is being corrected. Runs before the field's own listener.
$("form").addEventListener("input", (event) => checked.delete(event.target.id), true);

number.addEventListener("input", (event) => {
  formatCardNumber(event, number.value, number.selectionStart);
  update();
});

expiry.addEventListener("input", () => {
  const atEnd = expiry.selectionStart === expiry.value.length;
  const digits = digitsOf(expiry.value).slice(0, 4);
  const formatted = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
  if (atEnd || expiry.value !== formatted) expiry.value = formatted;
  update();
});

cvv.addEventListener("input", () => {
  if (/\D/.test(cvv.value)) cvv.value = digitsOf(cvv.value);
  update();
});

// The security code is on the back of most cards, so turn the card over.
cvv.addEventListener("focus", () => $("card").classList.add("back-showing"));
cvv.addEventListener("blur", () => $("card").classList.remove("back-showing"));

$("form").addEventListener("submit", (event) => {
  event.preventDefault();
  const fields = [number, expiry, cvv];
  for (const field of fields) checked.add(field.id);
  update();

  const firstInvalid = fields.find((field) => field.getAttribute("aria-invalid") === "true");
  $("result").textContent = firstInvalid ? "Check the fields marked in red" : "All details are valid";
  $("result").className = firstInvalid ? "invalid" : "valid";
  firstInvalid?.focus();
});

for (const button of document.querySelectorAll(".copy")) {
  button.addEventListener("click", async () => {
    const code = document.querySelector(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = "Copied";
    } catch {
      getSelection().selectAllChildren(code);
      button.textContent = "Selected";
    }
    setTimeout(() => { button.textContent = "Copy"; }, 2000);
  });
}

const topics = {
  card: { name: "Request a new card", question: "Which card, and what do its numbers start with?" },
  wrong: { name: "Report a wrong result", question: "What happened, and what did you expect?" },
  bug: { name: "Report another problem", question: "What went wrong, and in which browser or Node.js version?" },
  idea: { name: "Suggest an improvement", question: "What would you like to see?" },
  question: { name: "Ask a question", question: "What would you like to know?" },
};

const showDetailsError = (text) => {
  $("details-message").textContent = text;
  $("details-field").className = text ? "invalid" : "";
  $("details").setAttribute("aria-invalid", String(Boolean(text)));
};

const showTopic = () => {
  $("details-label").textContent = topics[$("topic").value].question;
  showDetailsError("");
};

for (const [value, { name }] of Object.entries(topics)) $("topic").append(new Option(name, value));
$("topic").addEventListener("change", showTopic);
$("details").addEventListener("input", () => showDetailsError(""));
showTopic();

// Put together when needed, so simple spam bots do not find the address in the page.
const mailAddress = () => ["naseefro2", "gmail.com"].join("@");

$("feedback-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const details = $("details").value.trim();
  let error = "";
  if (!details) error = "Write a short message first";
  // Email is not a safe place for card details, so never pass on a possible full card number.
  else if (/\d(?:[\s-]*\d){11,}/.test(details)) error = "Remove the card number. The first 6 digits are enough.";
  if (error) {
    showDetailsError(error);
    $("details").focus();
    return;
  }
  const summary = details.split("\n")[0];
  const subject = `js-card-validation: ${topics[$("topic").value].name}: ${summary.length > 60 ? `${summary.slice(0, 60).trimEnd()}…` : summary}`;
  const body = `${details}\n\nSent from the js-card-validation demo page`.replace(/\r?\n/g, "\r\n");
  const link = $("mail-link");
  link.textContent = mailAddress();
  link.href = `mailto:${mailAddress()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  $("mail-help").hidden = false;
  link.click();
});

const tabs = [...document.querySelectorAll("[role=tab]")];
const selectTab = (selected) => {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    $(tab.getAttribute("aria-controls")).hidden = !active;
  }
  // The tabs scroll sideways on small screens.
  selected.scrollIntoView({ block: "nearest", inline: "nearest" });
};
tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => {
    selectTab(tab);
    tab.focus(); // Safari does not focus buttons on click, and the arrow keys need it.
  });
  tab.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = tabs.at((index + step) % tabs.length);
    selectTab(next);
    next.focus();
  });
});
for (const code of document.querySelectorAll("[role=tabpanel][hidden] code")) {
  highlight(code, code.textContent);
}

useSample("Visa");
