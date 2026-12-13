import { randomInt, timingSafeEqual } from 'node:crypto';
import { normalizePasscode } from './sharePageTransforms';
import { PASSCODE_ALPHABET, PASSCODE_LENGTH } from './sharePageTypes';

export const generatePasscode = () =>
  Array.from(
    { length: PASSCODE_LENGTH },
    () => PASSCODE_ALPHABET[randomInt(PASSCODE_ALPHABET.length)],
  ).join('');

export const isPasscodeMatch = (input: string, passcode: string) => {
  const given = Buffer.from(normalizePasscode(input));
  const expected = Buffer.from(passcode);

  return given.length === expected.length && timingSafeEqual(given, expected);
};
