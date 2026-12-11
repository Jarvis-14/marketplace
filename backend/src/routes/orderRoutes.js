const router = require('express').Router();
const { createOrder, getOrder } = require('../controllers/orderController');
const { validateOrder } = require('../middleware/validateOrder');

router.post('/', validateOrder, createOrder); // validate first, so bad input never reaches the DB
router.get('/:id', getOrder);

module.exports = router;
