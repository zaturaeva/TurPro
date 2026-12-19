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
});
