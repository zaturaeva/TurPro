const {
    isValidEmail,
    validationError
} = require('./commonValidators');

function validateSubscription(req, res, next) {
    const { email } = req.body;

    if (!isValidEmail(email)) {
        return validationError(res, 'Укажите корректный email');
    }

    req.body.email = email.trim().toLowerCase();

    next();
}

module.exports = validateSubscription;