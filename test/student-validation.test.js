const test = require('node:test');
const assert = require('node:assert/strict');
const Student = require('../models/Student');

test('rejects age values outside the allowed range', () => {
  const student = new Student({
    name: 'Alice',
    age: 0,
    course: 'Computer Science',
    email: 'alice@example.com'
  });

  const error = student.validateSync();
  assert.ok(error);
  assert.match(error.message, /age/i);
});

test('rejects invalid email addresses', () => {
  const student = new Student({
    name: 'Alice',
    age: 20,
    course: 'Computer Science',
    email: 'not-an-email'
  });

  const error = student.validateSync();
  assert.ok(error);
  assert.match(error.message, /email/i);
});
