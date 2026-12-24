import { test } from "node:test";
import assert from "node:assert/strict";
import { generatePassword } from "../app/generador-contrasenas/password.ts";

const digits = { lowercase: false, uppercase: false, numbers: true, symbols: false };

test("respeta los grupos elegidos y los extremos de longitud", () => {
  for (const [key, pattern] of Object.entries({
    lowercase: /^[a-z]+$/, uppercase: /^[A-Z]+$/, numbers: /^[0-9]+$/, symbols: /^[^a-zA-Z0-9]+$/,
  })) {
    for (const length of [8, 16, 64]) {
      const password = generatePassword(length, { ...digits, numbers: false, [key]: true });
      assert.equal(password.length, length);
      assert.match(password, pattern);
    }
  }
});

test("rechaza longitudes inválidas y alfabetos vacíos", () => {
  for (const n of [7, 65, 9.5, NaN]) assert.throws(() => generatePassword(n, digits), RangeError);
  assert.throws(() => generatePassword(16, { ...digits, numbers: false }), RangeError);
});

test("descarta bytes fuera de rango y pide otro bloque a Web Crypto", (t) => {
  const rng = t.mock.method(crypto, "getRandomValues", (bytes) =>
    bytes.fill(rng.mock.callCount() === 0 ? 255 : 249)
  );
  assert.equal(generatePassword(8, digits), "99999999");
  assert.equal(rng.mock.callCount(), 2);
});

test("si falla Web Crypto no usa un generador alternativo", (t) => {
  t.mock.method(crypto, "getRandomValues", () => { throw new Error("sin entropía"); });
  assert.throws(() => generatePassword(16, digits), /sin entropía/);
});
