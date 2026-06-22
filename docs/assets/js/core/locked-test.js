export const LOCKED_TEST_ALGORITHM = "AES-GCM";
export const LOCKED_TEST_KDF = "PBKDF2-SHA256";
export const LOCKED_TEST_ITERATIONS = 150000;

export class LockedTestError extends Error {
  constructor(message, code) {
    super(message);
    this.name = "LockedTestError";
    this.code = code;
  }
}

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function bytesToBase64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(value) {
  try {
    const binary = atob(value);
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  } catch {
    throw new LockedTestError("Invalid encrypted test data.", "LOCKED_FORMAT_INVALID");
  }
}

async function deriveKey(accessCode, salt, iterations, usages) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(accessCode),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt,
      iterations,
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    usages,
  );
}

export function isLockedTest(value) {
  return Boolean(value && typeof value === "object" && value.locked === true);
}

export function validateLockedTestEnvelope(value) {
  if (!isLockedTest(value)) {
    throw new LockedTestError("Locked test wrapper is invalid.", "LOCKED_FORMAT_INVALID");
  }

  const metadataValid =
    value.schemaVersion === 1 &&
    hasText(value.id) &&
    Number.isInteger(value.version) &&
    value.version > 0 &&
    hasText(value.title) &&
    hasText(value.description) &&
    hasText(value.language);
  const encryption = value.encryption;
  const encryptionValid =
    encryption &&
    typeof encryption === "object" &&
    encryption.algorithm === LOCKED_TEST_ALGORITHM &&
    encryption.kdf === LOCKED_TEST_KDF &&
    Number.isInteger(encryption.iterations) &&
    encryption.iterations >= LOCKED_TEST_ITERATIONS &&
    encryption.iterations <= 2000000 &&
    hasText(encryption.salt) &&
    hasText(encryption.iv) &&
    hasText(encryption.ciphertext);

  if (!metadataValid || !encryptionValid) {
    throw new LockedTestError("Locked test wrapper is invalid.", "LOCKED_FORMAT_INVALID");
  }

  const salt = base64ToBytes(encryption.salt);
  const iv = base64ToBytes(encryption.iv);
  const ciphertext = base64ToBytes(encryption.ciphertext);
  if (salt.length < 16 || iv.length !== 12 || ciphertext.length < 17) {
    throw new LockedTestError("Locked test wrapper is invalid.", "LOCKED_FORMAT_INVALID");
  }
  return value;
}

export async function encryptTest(test, accessCode, options = {}) {
  if (!hasText(accessCode)) {
    throw new LockedTestError("Access code is required.", "ACCESS_CODE_REQUIRED");
  }
  const iterations = options.iterations ?? LOCKED_TEST_ITERATIONS;
  if (!Number.isInteger(iterations) || iterations < LOCKED_TEST_ITERATIONS) {
    throw new LockedTestError("PBKDF2 iterations are too low.", "LOCKED_FORMAT_INVALID");
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(accessCode, salt, iterations, ["encrypt"]);
  const plaintext = new TextEncoder().encode(JSON.stringify(test));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext),
  );

  return {
    schemaVersion: 1,
    id: test.id,
    version: test.version,
    title: test.title,
    description: test.description,
    language: test.language,
    locked: true,
    encryption: {
      algorithm: LOCKED_TEST_ALGORITHM,
      kdf: LOCKED_TEST_KDF,
      iterations,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(ciphertext),
    },
  };
}

export async function decryptTest(envelope, accessCode) {
  validateLockedTestEnvelope(envelope);
  if (!hasText(accessCode)) {
    throw new LockedTestError("Access code is required.", "ACCESS_CODE_REQUIRED");
  }

  try {
    const salt = base64ToBytes(envelope.encryption.salt);
    const iv = base64ToBytes(envelope.encryption.iv);
    const ciphertext = base64ToBytes(envelope.encryption.ciphertext);
    const key = await deriveKey(
      accessCode,
      salt,
      envelope.encryption.iterations,
      ["decrypt"],
    );
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      ciphertext,
    );
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plaintext));
  } catch (error) {
    if (error instanceof LockedTestError && error.code === "LOCKED_FORMAT_INVALID") {
      throw error;
    }
    throw new LockedTestError("Unable to unlock test.", "UNLOCK_FAILED");
  }
}
