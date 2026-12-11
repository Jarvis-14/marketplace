const orderService = require('../services/orderService');
const { parseId } = require('./productController');

async function createOrder(req, res) {
  const order = await orderService.createOrder(req.body);
  res.status(201).json(order); // 201 Created: a new resource now exists
}

async function getOrder(req, res) {
  res.json(await orderService.getOrderById(parseId(req.params.id, 'Order')));
}

module.exports = { createOrder, getOrder };
