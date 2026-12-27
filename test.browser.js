import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { chromium, firefox, webkit } from "playwright";

const source = await readFile(new URL("./main.js", import.meta.url), "utf8");

for (const browserType of [chromium, firefox, webkit]) {
  test(`${browserType.name()}: formats while typing and keeps the caret in place`, async () => {
    const browser = await browserType.launch();
    try {
      const page = await browser.newPage();
      await page.setContent('<input id="card" type="text">');
      await page.evaluate(async (code) => {
        const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
        const { formatCardNumber } = await import(url);
        document.querySelector("#card").addEventListener("input", (event) => {
          formatCardNumber(event, event.target.value, event.target.selectionStart);
        });
      }, source);

      const input = page.locator("#card");
      const state = () => input.evaluate((el) => [el.value, el.selectionStart, el.selectionEnd]);
      const setCaret = (position) => input.evaluate((el, p) => el.setSelectionRange(p, p), position);

      await input.focus();
      await page.keyboard.type("4111111111111111");
      assert.deepEqual(await state(), ["4111 1111 1111 1111", 19, 19], "typing");

      await setCaret(2);
      await page.keyboard.type("2");
      assert.deepEqual(await state(), ["4121 1111 1111 1111 1", 3, 3], "inserting");
      await page.keyboard.press("Backspace");
      assert.deepEqual(await state(), ["4111 1111 1111 1111", 2, 2], "deleting");

      await setCaret(5);
      await page.keyboard.press("Backspace");
      assert.deepEqual(await state(), ["4111 1111 1111 1111", 4, 4], "deleting a space");

      await input.fill("");
      await page.keyboard.type("378282246310005");
      assert.deepEqual(await state(), ["3782 822463 10005", 17, 17], "Amex");
    } finally {
      await browser.close();
    }
  });
}
