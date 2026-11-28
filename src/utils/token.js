const jwt = require("jsonwebtoken");

const generateToken = (id, secret, expTime) => {
  return jwt.sign({ id }, secret, { expiresIn: expTime });
};

module.exports = generateToken;