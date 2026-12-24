const PG_INT4_MAX = 2147483647;
const MAX_ORDER_MESSAGE_LENGTH = 2000;

function createValidationError(message) {
  const err = new Error(message);
  err.statusCode = 400;
  err.expose = true;
  return err;
}

function parsePositiveInt4(rawValue, fieldName) {
  if (typeof rawValue !== 'string' || !/^\d+$/.test(rawValue)) {
    throw createValidationError(`無效的 ${fieldName}`);
  }

  const parsed = Number(rawValue);
  if (!Number.isSafeInteger(parsed) || parsed <= 0 || parsed > PG_INT4_MAX) {
    throw createValidationError(`無效的 ${fieldName}`);
  }

  return parsed;
}

function parseOrderMessage(rawMessage) {
  if (typeof rawMessage !== 'string') {
    throw createValidationError('醫囑內容（message）必須為字串');
  }

  if (rawMessage.includes('\0')) {
    throw createValidationError('醫囑內容（message）不可包含無效控制字元');
  }

  const trimmed = rawMessage.trim();
  if (trimmed.length === 0) {
    throw createValidationError('醫囑內容（message）不可為空白');
  }

  if (Array.from(trimmed).length > MAX_ORDER_MESSAGE_LENGTH) {
    throw createValidationError(
      `醫囑內容（message）不可超過 ${MAX_ORDER_MESSAGE_LENGTH} 字`
    );
  }

  return trimmed;
}

module.exports = {
  PG_INT4_MAX,
  MAX_ORDER_MESSAGE_LENGTH,
  parsePositiveInt4,
  parseOrderMessage,
};
