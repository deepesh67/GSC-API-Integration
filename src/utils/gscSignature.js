const crypto = require('crypto');

/**
 * Validates the GSC+ signature for incoming Seamless Wallet APIs
 * md5(operator_code + request_time + action + secret_key)
 */
function verifyWalletSignature(operator_code, request_time, action, secret_key, signature) {
  const rawString = `${operator_code}${request_time}${action}${secret_key}`;
  const generated = crypto.createHash('md5').update(rawString).digest('hex');
  return generated === signature;
}

/**
 * Generates the GSC+ signature for outgoing Operator APIs
 * md5(request_time + secret_key + action + operator_code)
 */
function generateOperatorSignature(request_time, secret_key, action, operator_code) {
  const rawString = `${request_time}${secret_key}${action}${operator_code}`;
  return crypto.createHash('md5').update(rawString).digest('hex');
}

module.exports = {
  verifyWalletSignature,
  generateOperatorSignature
};
