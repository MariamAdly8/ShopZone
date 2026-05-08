// Validation utilities

export function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
}

export function validatePhone(phone) {
  const re = /^\+?[\d\s\-()]{7,15}$/;
  return re.test(phone);
}

export function validatePassword(password) {
  // At least 8 chars, 1 uppercase, 1 lowercase, 1 number
  const re = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
  return re.test(password);
}

export function validateRequired(value) {
  return value !== null && value !== undefined && String(value).trim() !== '';
}

export function validateMinLength(value, min) {
  return String(value).trim().length >= min;
}

export function validateMaxLength(value, max) {
  return String(value).trim().length <= max;
}

export function validatePrice(value) {
  const num = parseFloat(value);
  return !isNaN(num) && num >= 0;
}

export function validatePositiveInteger(value) {
  return Number.isInteger(Number(value)) && Number(value) > 0;
}

/**
 * Validates a registration form object.
 * Returns { valid: bool, errors: { field: message } }
 */
export function validateRegistration(data) {
  const errors = {};

  if (!validateRequired(data.name)) {
    errors.name = 'Name is required';
  } else if (!validateMinLength(data.name, 2)) {
    errors.name = 'Name must be at least 2 characters';
  }

  if (!validateRequired(data.email)) {
    errors.email = 'Email is required';
  } else if (!validateEmail(data.email)) {
    errors.email = 'Invalid email address';
  }

  if (data.phone && !validatePhone(data.phone)) {
    errors.phone = 'Invalid phone number';
  }

  if (!validateRequired(data.password)) {
    errors.password = 'Password is required';
  } else if (!validatePassword(data.password)) {
    errors.password = 'Password must be at least 8 chars with uppercase, lowercase, and number';
  }

  if (data.password !== data.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Validates a product form object.
 */
export function validateProduct(data) {
  const errors = {};

  if (!validateRequired(data.name)) errors.name = 'Product name is required';
  if (!validateRequired(data.description)) errors.description = 'Description is required';
  if (!validateRequired(data.price) || !validatePrice(data.price)) errors.price = 'Valid price required';
  if (!validateRequired(data.category)) errors.category = 'Category is required';
  if (!validatePositiveInteger(data.stock)) errors.stock = 'Stock must be a positive number';

  return { valid: Object.keys(errors).length === 0, errors };
}