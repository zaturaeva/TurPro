const express = require('express');

const router = express.Router();

const catalogController = require('../controllers/catalogController');

router.get('/promos', catalogController.getPromos);
router.get('/services', catalogController.getServices);
router.get('/reviews', catalogController.getReviews);

module.exports = router;