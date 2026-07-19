function loginUser(username, password) {
  if (username === 'admin' && password === 'admin123') {
    return { username, role: 'admin' };
  }

  if (username === 'student' && password === 'student123') {
    return { username, role: 'student' };
  }

  return null;
}

module.exports = {
  loginUser,
};
