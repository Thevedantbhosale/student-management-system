const test = require('node:test');
const assert = require('node:assert/strict');
const { loginUser } = require('../auth');

test('accepts admin credentials', () => {
  const user = loginUser('admin', 'admin123');
  assert.deepEqual(user, { username: 'admin', role: 'admin' });
});

test('accepts student credentials', () => {
  const user = loginUser('student', 'student123');
  assert.deepEqual(user, { username: 'student', role: 'student' });
});

test('rejects invalid credentials', () => {
  const user = loginUser('unknown', 'wrong');
  assert.equal(user, null);
});
