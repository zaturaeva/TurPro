const subscriptionService = require('../services/subscriptionService');
const asyncHandler = require('../middleware/asyncHandler');

const createSubscription = asyncHandler(async (req, res) => {
    const { email } = req.body;

    const subscription =
        await subscriptionService.createSubscription(email);

    res.status(201).json({
        success: true,
        message: 'Вы успешно подписались на акции',
        data: subscription
    });
});

module.exports = {
    createSubscription
};