/**
 * Reads request input on the server. Each reader returns the value when it is valid and otherwise
 * throws an AppError (400) with the caller's message, so routes validate in one line.
 */
import {fail} from './errors';

/** A JSON object whose fields are not checked yet (a request body). */
export type JsonObject = Record<string, unknown>;

/** True for a plain JSON object (not null, not an array): its fields can then be read one by one. */
export function isRecord(value: unknown): value is JsonObject {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

type StringRule = {
  /** The message the user sees when the value is not valid. */
  message: string;
  /** The most characters allowed. */
  max: number;
  /** True when blank text (only spaces) is not allowed. */
  required?: boolean;
};

/** A string input within `max` characters (and not blank when `required`). */
export function readString(value: unknown, rule: StringRule): string {
  if (typeof value !== 'string') fail(rule.message);
  if (rule.required && !value.trim()) fail(rule.message);
  if (value.length > rule.max) fail(rule.message);
  return value;
}

/** True for a UUID (the app's row ids), so a malformed id is a 404 before any query. */
export function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

/** A whole number within [min, max]. */
export function readInteger(value: unknown, rule: {message: string; min: number; max: number}) {
  if (typeof value !== 'number' || !Number.isInteger(value)) fail(rule.message);
  if (value < rule.min || value > rule.max) fail(rule.message);
  return value;
}

/** A calendar day, YYYY-MM-DD, that exists. */
export function readDay(value: unknown, message: string) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail(message);
  const date = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) fail(message);
  return value;
}

/** A YouTube video id (11 characters of letters, digits, - and _). */
export function readVideoId(value: unknown, message: string) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(value)) fail(message);
  return value;
}
