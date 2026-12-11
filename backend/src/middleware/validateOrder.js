const AppError = require('../errors/AppError');

const MAX_QUANTITY_PER_ITEM = 10; // keep in sync with frontend/src/utils/constants.js
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^(\+91[\s-]?)?[6-9]\d{9}$/; // Indian mobile numbers

// WHY validate in the backend even though the form validates too: anyone can call the
// API directly (curl, Postman), skipping our React form. The server is the only trusted gate.
function validateOrder(req, res, next) {
  const { customerName, email, phone, deliveryAddress, items } = req.body || {};
  const errors = [];

  if (typeof customerName !== 'string' || customerName.trim().length < 2) {
    errors.push('customerName must be at least 2 characters');
  }
  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
    errors.push('email must be a valid email address');
  }
  if (typeof phone !== 'string' || !PHONE_PATTERN.test(phone.trim())) {
    errors.push('phone must be a valid 10-digit Indian mobile number');
  }
  if (typeof deliveryAddress !== 'string' || deliveryAddress.trim().length < 10) {
    errors.push('deliveryAddress must be at least 10 characters');
  }

  if (!Array.isArray(items) || items.length === 0) {
    errors.push('items must be a non-empty array');
  } else {
    items.forEach((item, i) => {
      if (!Number.isInteger(item?.productId) || item.productId < 1) {
        errors.push(`items[${i}].productId must be a positive integer`);
      }
      if (!Number.isInteger(item?.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY_PER_ITEM) {
        errors.push(`items[${i}].quantity must be a whole number from 1 to ${MAX_QUANTITY_PER_ITEM}`);
      }
    });
  }

  if (errors.length > 0) {
    return next(new AppError(400, 'Validation failed', errors));
  }

  // Store the cleaned values so later code never has to trim again.
  req.body.customerName = customerName.trim();
  req.body.email = email.trim().toLowerCase();
  req.body.phone = phone.trim();
  req.body.deliveryAddress = deliveryAddress.trim();
  next();
}

module.exports = { validateOrder, MAX_QUANTITY_PER_ITEM };
