const {
    isPositiveInteger,
    isValidDate,
    isValidEmail
} = require('../../src/validators/commonValidators');

describe('common validators', () => {
    test.each([1, '1', 42])('accepts positive integer %s', value => {
        expect(isPositiveInteger(value)).toBe(true);
    });

    test.each([0, -1, 1.5, 'abc', null])('rejects invalid integer %s', value => {
        expect(isPositiveInteger(value)).toBe(false);
    });

    test('validates real calendar dates', () => {
        expect(isValidDate('2028-02-29')).toBe(true);
        expect(isValidDate('2027-02-29')).toBe(false);
        expect(isValidDate('2027-13-01')).toBe(false);
    });

    test('validates and trims email addresses', () => {
        expect(isValidEmail(' user@example.com ')).toBe(true);
        expect(isValidEmail('invalid-email')).toBe(false);
        expect(isValidEmail(null)).toBe(false);
    });


test.each([
    [0, false],
    [-10, false],
    [1, true],
    ['25', true],
    ['1.5', false],
    ['', false],
    [null, false]
])('проверяет положительное целое число: %s', (value, expected) => {
    expect(isPositiveInteger(value)).toBe(expected);
});

test.each([
    '2028-02-29',
    '2027-04-31',
    '2027-00-10',
    '2027-12-32',
    'не дата',
    ''
])('проверяет некорректные даты: %s', value => {
    if (value === '2028-02-29') {
        expect(isValidDate(value)).toBe(true);
    } else {
        expect(isValidDate(value)).toBe(false);
    }
});

test.each([
    'test@example.com',
    'test.example.com',
    '@example.com',
    'test@',
    '',
    null
])('проверяет email: %s', value => {
    if (value === 'test@example.com') {
        expect(isValidEmail(value)).toBe(true);
    } else {
        expect(isValidEmail(value)).toBe(false);
    }
});

});