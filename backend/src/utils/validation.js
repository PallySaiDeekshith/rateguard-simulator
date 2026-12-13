/**
 * Input and configuration validation helpers.
 * Keeps validation logic centralized and returns human-readable error messages.
 */

export class ValidationError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = statusCode;
  }
}

export function validateApiKey(apiKey) {
  if (typeof apiKey !== 'string' || apiKey.trim().length === 0) {
    throw new ValidationError('apiKey must be a non-empty string (e.g. "CLIENT_A").');
  }
  const cleaned = apiKey.trim();
  if (cleaned.length > 64) {
    throw new ValidationError('apiKey must be 64 characters or fewer.');
  }
  if (!/^[A-Za-z0-9_-]+$/.test(cleaned)) {
    throw new ValidationError(
      'apiKey may only contain letters, numbers, underscores, and hyphens.'
    );
  }
  return cleaned;
}

export function validatePositiveInt(value, fieldName, { min = 1, max = 100_000 } = {}) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new ValidationError(
      `${fieldName} must be an integer between ${min} and ${max}.`
    );
  }
  return num;
}

export function validatePositiveNumber(value, fieldName, { min = 0.01, max = 86_400, allowZero = false } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new ValidationError(`${fieldName} must be a valid finite number.`);
  }
  if (allowZero ? num < 0 : num < min) {
    throw new ValidationError(
      allowZero
        ? `${fieldName} must be 0 or greater.`
        : `${fieldName} must be at least ${min}.`
    );
  }
  if (num > max) {
    throw new ValidationError(`${fieldName} must be ${max} or less.`);
  }
  return num;
}

export function validateSimulationConfig(rawConfig = {}, fallback = {}) {
  const merged = {
    limit: rawConfig.limit ?? fallback.limit ?? 5,
    windowSizeSeconds: rawConfig.windowSizeSeconds ?? fallback.windowSizeSeconds ?? 10,
    bucketCapacity: rawConfig.bucketCapacity ?? fallback.bucketCapacity ?? 5,
    refillRatePerSecond:
      rawConfig.refillRatePerSecond ?? fallback.refillRatePerSecond ?? 0.5,
  };

  return {
    limit: validatePositiveInt(merged.limit, 'limit', { min: 1, max: 10_000 }),
    windowSizeSeconds: validatePositiveNumber(
      merged.windowSizeSeconds,
      'windowSizeSeconds',
      { min: 1, max: 3600 }
    ),
    bucketCapacity: validatePositiveInt(merged.bucketCapacity, 'bucketCapacity', {
      min: 1,
      max: 10_000,
    }),
    refillRatePerSecond: validatePositiveNumber(
      merged.refillRatePerSecond,
      'refillRatePerSecond',
      { min: 0, max: 10_000, allowZero: true }
    ),
  };
}
