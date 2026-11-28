const pool = require('../config/db');

async function createSubscription(email) {
    try {
        const [result] = await pool.execute(
            `INSERT INTO subscriptions (email)
             VALUES (?)`,
            [email.toLowerCase()]
        );

        return {
            id: result.insertId,
            email: email.toLowerCase()
        };
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            const duplicateError = new Error(
                'Этот email уже подписан на акции'
            );

            duplicateError.statusCode = 409;
            duplicateError.code = 'SUBSCRIPTION_EXISTS';

            throw duplicateError;
        }

        throw error;
    }
}

module.exports = {
    createSubscription
};