// Keep in sync with MAX_QUANTITY_PER_ITEM in backend/src/middleware/validateOrder.js
export const MAX_QUANTITY_PER_ITEM = 10;

// WHY an env variable: the API address differs per environment (laptop, Docker, Kubernetes).
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
