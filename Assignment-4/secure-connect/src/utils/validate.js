const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

function validateSignup({ username, email, password } = {}) {
  const errors = [];
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(clean(username))) errors.push('username must be 3-20 letters, numbers or underscores');
  if (!EMAIL_RE.test(clean(email))) errors.push('email is not valid');
  if (typeof password !== 'string' || password.length < 6) errors.push('password must be at least 6 characters');
  return errors;
}

function validateNote({ title, content } = {}, partial = false) {
  const errors = [];
  if (!partial || title !== undefined) {
    if (!clean(title) || clean(title).length > 100) errors.push('title is required (max 100 characters)');
  }
  if (!partial || content !== undefined) {
    if (typeof content !== 'string' || content.length > 5000) errors.push('content must be text (max 5000 characters)');
  }
  return errors;
}

module.exports = { clean, validateSignup, validateNote };
