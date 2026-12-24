const charsets = {
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  numbers: "0123456789",
  symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?",
};

export type Options = Record<keyof typeof charsets, boolean>;

export function generatePassword(length: number, options: Options): string {
  if (!Number.isInteger(length) || length < 8 || length > 64) {
    throw new RangeError("Longitud fuera de rango");
  }
  const chars = (Object.keys(charsets) as (keyof Options)[])
    .filter((key) => options[key])
    .map((key) => charsets[key])
    .join("");
  if (!chars) throw new RangeError("Elegí al menos un grupo");

  // Descartar el último bloque incompleto evita el sesgo de tomar el módulo de 256.
  const limit = 256 - (256 % chars.length);
  const bytes = new Uint8Array(length);
  let password = "";
  while (password.length < length) {
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte < limit) password += chars[byte % chars.length];
      if (password.length === length) break;
    }
  }
  return password;
}
