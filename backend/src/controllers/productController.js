// Controllers translate HTTP <-> service calls. No SQL and no business rules here.
const productService = require('../services/productService');
const AppError = require('../errors/AppError');

// Shared by product and order controllers: ids in URLs are text, so check they are real integers.
function parseId(raw, label) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, `${label} id must be a positive integer`);
  return id;
}

async function listProducts(req, res) {
  res.json(await productService.getAllProducts());
}

async function getProduct(req, res) {
  res.json(await productService.getProductById(parseId(req.params.id, 'Product')));
}

module.exports = { listProducts, getProduct, parseId };
