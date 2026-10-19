const { strongPassword, isValidEmail } = require('../../utils/validators');

describe('strongPassword (unit)', () => {
  test.each([
    ['Thyroid@123', true],
    ['Abcdef1!', true],
    ['abc123', false],
    ['abcdefgh', false],
    ['ABCDEFG1!', false],
    ['Abcdefgh!', false],
    ['Abcdefg12', false],
    ['Ab1!', false],
    ['', false],
  ])('%s -> %s', (pw, expected) => {
    expect(strongPassword(pw)).toBe(expected);
  });

  test('rejects non-string input', () => {
    expect(strongPassword({ $ne: null })).toBe(false);
    expect(strongPassword(undefined)).toBe(false);
    expect(strongPassword(12345678)).toBe(false);
  });
});

describe('isValidEmail (unit)', () => {
  test.each([
    ['a@b.com', true],
    ['user.name@mail.co.in', true],
    ['no-at-sign.com', false],
    ['a@b', false],
    ['a b@c.com', false],
    ['', false],
  ])('%s -> %s', (e, expected) => expect(isValidEmail(e)).toBe(expected));

  test('rejects non-string', () => expect(isValidEmail({ $gt: '' })).toBe(false));
});
