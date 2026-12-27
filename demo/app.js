import {
  formatCardNumber,
  formatCardNumberValue,
  getCardDetailsByType,
  getCardNumberDetails,
  isValidCvv,
  isValidExpiry,
  validateCardNumber,
} from "../main.js";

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

const show = (id, text, state = "") => {
  if ($(id).textContent !== text) $(id).textContent = text;
  $(id).className = state;
};

const listLengths = (lengths) =>
  lengths.length === 1 ? `${lengths[0]}` : `${lengths.slice(0, -1).join(", ")} or ${lengths.at(-1)}`;

const describeNumber = () => {
  const details = getCardNumberDetails(number.value);
  const { valid, reason } = validateCardNumber(number.value);
  const length = digitsOf(number.value).length;

  if (valid) return [`Valid ${details.displayName} number`, "valid"];
  if (reason === "empty") return ["Type a number or pick a test number"];
  if (reason === "checksum") return ["Checksum does not match. One of the digits is wrong.", "invalid"];
  if (reason === "length") {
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

/** Each digit draws three parallel waves. Its position and value decide their shape. */
const strandPath = (digit, index) => {
  const waves = 1.5 + digit * 0.35;
  const height = 60 + ((digit * 37 + index * 53) % 150);
  let path = "";
  for (let copy = 0; copy < 3; copy += 1) {
    for (let x = 0; x <= 856; x += 8) {
      const t = x / 856;
      const swell = 0.35 + 0.65 * Math.sin(Math.PI * t) ** 2;
      const y = 270 + Math.sin(t * waves * 2 * Math.PI + index * 0.7 + copy * 0.12) * height * swell;
      path += `${x ? "L" : "M"}${x} ${y.toFixed(1)}`;
    }
  }
  return path;
};

const drawStrands = (digits) => {
  const svg = $("strands");
  while (svg.childElementCount > digits.length) svg.lastElementChild.remove();
  [...digits].forEach((digit, index) => {
    const current = svg.children[index];
    if (current?.dataset.digit === digit) return;
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", strandPath(Number(digit), index));
    path.setAttribute("pathLength", "1");
    path.dataset.digit = digit;
    path.classList.add("new");
    path.addEventListener("animationend", () => path.classList.remove("new"));
    if (current) current.replaceWith(path);
    else svg.append(path);
  });
};

const showChecksum = (digits) => {
  let sum = 0;
  const items = [...digits].map((digit, index) => {
    const doubled = (digits.length - index) % 2 === 0;
    let counted = Number(digit) * (doubled ? 2 : 1);
    if (counted > 9) counted -= 9;
    sum += counted;
    const item = element("li", undefined, doubled ? "doubled" : "");
    item.append(element("span", digit, "digit"), element("span", counted, "counted"));
    return item;
  });
  $("digits").replaceChildren(...items);

  if (!digits) show("sum", "Enter a card number to see the sum.", "sum");
  else if (getCardNumberDetails(digits)?.code === "UnionPay") {
    show("sum", `Total ${sum}. This check is skipped for UnionPay, because some genuine cards do not follow it.`, "sum");
  } else {
    show("sum", `Total ${sum}. ${sum % 10 === 0 ? "This is a multiple of 10." : "This is not a multiple of 10."}`, "sum");
  }
};

const showSnippet = () => {
  const value = number.value || "4111 1111 1111 1111";
  const { valid, reason } = validateCardNumber(value);
  const code = getCardNumberDetails(value)?.code;
  $("snippet").textContent = `import { validateCardNumber, getCardNumberDetails } from "js-card-validation";

validateCardNumber("${value}");
// { valid: ${valid}, reason: ${JSON.stringify(reason)} }

getCardNumberDetails("${value}")${code ? ".code" : ""};
// ${JSON.stringify(code ?? null)}`;
};

const update = () => {
  const digits = digitsOf(number.value);
  const details = getCardNumberDetails(digits);
  $("type").textContent = details?.displayName ?? "";
  show("number-message", ...describeNumber());
  show("expiry-message", ...describeExpiry());
  show("cvv-message", ...describeCvv());
  drawStrands(digits);
  showChecksum(digits);
  showSnippet();
  for (const button of $("samples").children) {
    button.setAttribute("aria-pressed", String(samples[button.dataset.type] === digits));
  }
};

const useSample = (type) => {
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

$("form").addEventListener("submit", (event) => event.preventDefault());

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("install").textContent);
    $("copy").textContent = "Copied";
  } catch {
    getSelection().selectAllChildren($("install"));
    $("copy").textContent = "Selected";
  }
  setTimeout(() => { $("copy").textContent = "Copy"; }, 2000);
});

useSample("Visa");
