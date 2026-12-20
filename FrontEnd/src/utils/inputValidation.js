/**
 * Input sanitization and validation utilities
 */

export const sanitizeString = (str) => {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/[<>]/g, '');
};

export const validators = {
  email: (email) => {
    const sanitized = sanitizeString(email);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return {
      isValid: emailRegex.test(sanitized),
      sanitized,
      error: emailRegex.test(sanitized) ? null : 'Please enter a valid email address.',
    };
  },
  password: (password) => {
    if (!password || password.length < 6) {
      return { isValid: false, error: 'Password must be at least 6 characters long.' };
    }
    return { isValid: true, error: null };
  },
  login: (formData) => {
    const errors = [];
    const emailVal = validators.email(formData.email);
    const passVal = validators.password(formData.password);

    if (!emailVal.isValid) errors.push(emailVal.error);
    if (!passVal.isValid) errors.push(passVal.error);

    return {
      isValid: errors.length === 0,
      errors,
      sanitizedData: {
        email: emailVal.sanitized,
        password: formData.password,
      },
    };
  },
};
