const test = require('node:test');
const assert = require('node:assert/strict');
const {
  PG_INT4_MAX,
  MAX_ORDER_MESSAGE_LENGTH,
  parsePositiveInt4,
  parseOrderMessage,
} = require('../src/validators/orderValidators');

test('parsePositiveInt4 accepts valid positive int4 strings', () => {
  assert.equal(parsePositiveInt4('1', 'patientId'), 1);
  assert.equal(parsePositiveInt4(String(PG_INT4_MAX), 'orderId'), PG_INT4_MAX);
});

test('parsePositiveInt4 rejects zero, negative, float, non-numeric, and int4 overflow with 400', () => {
  const invalidValues = [
    '0',
    '-1',
    '1.5',
    'abc',
    ' 1 ',
    '',
    String(PG_INT4_MAX + 1),
    '999999999999',
    undefined,
    null,
  ];

  for (const value of invalidValues) {
    assert.throws(
      () => parsePositiveInt4(value, 'patientId'),
      (err) => err.statusCode === 400 && err.expose === true
    );
  }
});

test('parseOrderMessage accepts valid trimmed multiline text and up to 2000 Unicode code points', () => {
  assert.equal(
    parseOrderMessage('  超過120請施打8u\n飯前量測  '),
    '超過120請施打8u\n飯前量測'
  );
  const maxEmojiText = '😀'.repeat(MAX_ORDER_MESSAGE_LENGTH);
  assert.equal(parseOrderMessage(maxEmojiText), maxEmojiText);
});

test('parseOrderMessage rejects non-string, blank, NUL byte, and >2000 code points with 400', () => {
  const invalidMessages = [
    undefined,
    null,
    123,
    '',
    '   \t\r\n  ',
    '合法文字\0無效字元',
    '😀'.repeat(MAX_ORDER_MESSAGE_LENGTH + 1),
  ];

  for (const msg of invalidMessages) {
    assert.throws(
      () => parseOrderMessage(msg),
      (err) => err.statusCode === 400 && err.expose === true
    );
  }
});
