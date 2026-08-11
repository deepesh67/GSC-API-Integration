const axios = require('axios');
const { generateOperatorSignature } = require('../utils/gscSignature');

const getBaseUrl = () => process.env.GSC_API_BASE_URL;
const getOperatorCode = () => process.env.GSC_OPERATOR_CODE;
const getSecretKey = () => process.env.GSC_SECRET_KEY;

const makeRequest = async (method, endpoint, action, params = {}, data = {}) => {
  const request_time = Math.floor(Date.now() / 1000);
  const operator_code = getOperatorCode();
  const secret_key = getSecretKey();
  
  const sign = generateOperatorSignature(request_time, secret_key, action, operator_code);
  
  const commonData = {
    operator_code,
    request_time,
    sign
  };

  const url = `${getBaseUrl()}${endpoint}`;

  try {
    let response;
    if (method.toUpperCase() === 'GET') {
      response = await axios.get(url, { params: { ...params, ...commonData } });
    } else {
      response = await axios.post(url, { ...data, ...commonData });
    }
    return response.data;
  } catch (error) {
    if (error.response) {
      throw error.response.data;
    }
    throw error;
  }
};

exports.launchGame = async (data) => {
  return await makeRequest('POST', '/api/operators/launch-game', 'launchgame', {}, data);
};

exports.getWagerList = async (params) => {
  return await makeRequest('GET', '/api/operators/wagers', 'getwagers', params);
};

exports.getWagerDetail = async (idOrCode) => {
  return await makeRequest('GET', `/api/operators/wagers/${idOrCode}`, 'getwager');
};

exports.getGameList = async (params) => {
  return await makeRequest('GET', '/api/operators/provider-games', 'gamelist', params);
};

exports.getGameHistory = async (wager_code) => {
  return await makeRequest('GET', `/api/operators/${wager_code}/game-history`, 'gamehistory');
};

exports.getProductList = async (params) => {
  return await makeRequest('GET', '/api/operators/available-products', 'product list', params);
};

exports.turnOnSuperLobby = async (data) => {
  return await makeRequest('POST', '/superlobby/launch', 'launchsuperlobby', {}, data);
};
