// All network calls live here, so pages never build URLs or parse errors themselves.
// If the API changes, this is the only frontend file that needs editing.
import { API_URL } from '../utils/constants';
export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
async function request(path, options) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, options);
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.error || 'Something went wrong', response.status, data?.details || []);
  }
  return data;
}
export const getProducts = () => request('/api/products');
export const getOrder = (id) => request(`/api/orders/${id}`);
export const createOrder = (order) =>
  request('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  });
