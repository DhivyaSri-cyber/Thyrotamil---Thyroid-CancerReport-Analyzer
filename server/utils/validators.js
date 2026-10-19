const strongPassword = (p) =>
  typeof p === 'string' &&
  p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p);

const isValidEmail = (e) => typeof e === 'string' && /^\S+@\S+\.\S+$/.test(e);

// Destructuring மற்றும் Direct import இரண்டிற்கும் பொருந்தும் வகையில்:
strongPassword.strongPassword = strongPassword;
strongPassword.validatePassword = strongPassword;
strongPassword.isValidEmail = isValidEmail;
strongPassword.validateEmail = isValidEmail;

module.exports = strongPassword;
