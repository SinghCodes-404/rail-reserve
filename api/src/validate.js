class InputError extends Error {
  constructor(field, message) {
    super(message);
    this.field = field;
  }
}

function oneOf(field, value, allowed) {
  const upper = typeof value === 'string' ? value.toUpperCase() : '';
  if (!allowed.includes(upper)) throw new InputError(field, `${field} must be one of ${allowed.join(', ')}`);
  return upper;
}

function parseBooking(body) {
  const { name, age, gender, preference, berthNumber } = body ?? {};

  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (trimmed.length < 2 || trimmed.length > 50) throw new InputError('name', 'name must be 2 to 50 characters');

  const years = age === '' || age === null ? NaN : Number(age);
  if (!Number.isInteger(years) || years < 1 || years > 120) {
    throw new InputError('age', 'age must be a whole number from 1 to 120');
  }

  // Optional. The engine checks whether the berth is still free.
  const berth = berthNumber ?? 0;
  if (!Number.isInteger(berth) || berth < 0 || berth > 32) {
    throw new InputError('berthNumber', 'berthNumber must be from 1 to 32');
  }

  return {
    name: trimmed,
    age: years,
    gender: oneOf('gender', gender, ['M', 'F']),
    preference: oneOf('preference', preference, ['LOWER', 'MIDDLE', 'UPPER']),
    berthNumber: berth,
  };
}

function parsePNR(pnr) {
  if (!/^\d{6}$/.test(pnr)) throw new InputError('pnr', 'pnr must be exactly 6 digits');
  return pnr;
}

module.exports = { InputError, parseBooking, parsePNR };
