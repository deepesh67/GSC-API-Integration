const request = require('supertest');
const app = require('./server');
const crypto = require('crypto');
const { db, run, initDb } = require('./src/db/database');

const generateSign = (operator_code, request_time, action) => {
  return crypto.createHash('md5').update(`${operator_code}${request_time}${action}secret123`).digest('hex');
};

async function runTest() {
  await initDb();
  
  // Make sure testuser123 exists
  await run(`INSERT OR IGNORE INTO players (member_account, balance) VALUES (?, ?)`, ['testuser123', 900]);

  const request_time = Math.floor(Date.now() / 1000).toString();
  const sign = generateSign('ABCD', request_time, 'deposit');

  const res = await request(app)
    .post('/v1/api/seamless/deposit')
    .send({
      operator_code: 'ABCD',
      request_time,
      sign,
      currency: 'CNY',
      batch_requests: [
        {
          member_account: 'testuser123',
          product_code: 1002,
          game_type: 'POKER',
          transactions: [
            {
              id: 'deposit-test-999',
              action: 'settled',
              wager_code: 'wager123',
              wager_status: 'SETTLED',
              amount: 500
            }
          ]
        }
      ]
    });
    
  console.log('RESPONSE:', JSON.stringify(res.body, null, 2));
  process.exit(0);
}

runTest();
