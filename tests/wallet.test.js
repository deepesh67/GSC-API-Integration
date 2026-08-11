process.env.NODE_ENV = 'test';
process.env.GSC_SECRET_KEY = 'testsecret';

const request = require('supertest');
const app = require('../server');
const { db, run, initDb } = require('../src/db/database');
const { verifyWalletSignature } = require('../src/utils/gscSignature');
const crypto = require('crypto');

const generateSign = (operator_code, request_time, action) => {
  return crypto.createHash('md5').update(`${operator_code}${request_time}${action}testsecret`).digest('hex');
};

beforeAll(async () => {
  await initDb();
});

beforeEach(async () => {
  await run('DELETE FROM wallet_transactions');
  await run('DELETE FROM players');
  await run('DELETE FROM wagers');
  await run('INSERT INTO players (member_account, balance) VALUES (?, ?)', ['testuser123', 1000]);
});

describe('Seamless Wallet APIs', () => {
  
  describe('POST /v1/api/seamless/balance', () => {
    it('should return balance for valid member', async () => {
      const request_time = Math.floor(Date.now() / 1000).toString();
      const sign = generateSign('ABCD', request_time, 'getbalance');
      
      const res = await request(app)
        .post('/v1/api/seamless/balance')
        .send({
          operator_code: 'ABCD',
          request_time,
          sign,
          batch_requests: [
            { member_account: 'testuser123', product_code: 1002 }
          ]
        });
        
      expect(res.statusCode).toEqual(200);
      expect(res.body.data[0].balance).toEqual(1000);
      expect(res.body.data[0].code).toEqual(0);
    });

    it('should return invalid signature error', async () => {
      const res = await request(app)
        .post('/v1/api/seamless/balance')
        .send({
          operator_code: 'ABCD',
          request_time: '123',
          sign: 'wrong',
          batch_requests: [
            { member_account: 'testuser123', product_code: 1002 }
          ]
        });
        
      expect(res.statusCode).toEqual(200);
      expect(res.body.data[0].code).toEqual(1004);
    });
  });

  describe('POST /v1/api/seamless/withdraw', () => {
    it('should withdraw successfully', async () => {
      const request_time = Math.floor(Date.now() / 1000).toString();
      const sign = generateSign('ABCD', request_time, 'withdraw');
      
      const res = await request(app)
        .post('/v1/api/seamless/withdraw')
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
                { id: 'tx1', action: 'bet', amount: 100 }
              ]
            }
          ]
        });
        
      expect(res.statusCode).toEqual(200);
      expect(res.body.data[0].code).toEqual(0);
      expect(res.body.data[0].before_balance).toEqual(1000);
      expect(res.body.data[0].balance).toEqual(900);
    });

    it('should fail if insufficient balance', async () => {
      const request_time = Math.floor(Date.now() / 1000).toString();
      const sign = generateSign('ABCD', request_time, 'withdraw');
      
      const res = await request(app)
        .post('/v1/api/seamless/withdraw')
        .send({
          operator_code: 'ABCD',
          request_time,
          sign,
          currency: 'CNY',
          batch_requests: [
            {
              member_account: 'testuser123',
              product_code: 1002,
              transactions: [
                { id: 'tx2', action: 'bet', amount: 2000 }
              ]
            }
          ]
        });
        
      expect(res.statusCode).toEqual(200);
      expect(res.body.data[0].code).toEqual(1001); // INSUFFICIENT_BALANCE
    });

    it('should handle duplicate transactions safely', async () => {
      const request_time = Math.floor(Date.now() / 1000).toString();
      const sign = generateSign('ABCD', request_time, 'withdraw');
      
      await run('INSERT INTO wallet_transactions (id, member_account, amount, action) VALUES (?, ?, ?, ?)', ['txdup', 'testuser123', 50, 'bet']);
      
      const res = await request(app)
        .post('/v1/api/seamless/withdraw')
        .send({
          operator_code: 'ABCD',
          request_time,
          sign,
          currency: 'CNY',
          batch_requests: [
            {
              member_account: 'testuser123',
              product_code: 1002,
              transactions: [
                { id: 'txdup', action: 'bet', amount: 50 }
              ]
            }
          ]
        });
        
      expect(res.statusCode).toEqual(200);
      expect(res.body.data[0].code).toEqual(1003); // DUPLICATE_TRANSACTION
    });
  });

  describe('POST /v1/api/seamless/deposit', () => {
    it('should deposit successfully', async () => {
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
              transactions: [
                { id: 'txdep1', action: 'settled', amount: 500 }
              ]
            }
          ]
        });
        
      expect(res.statusCode).toEqual(200);
      expect(res.body.data[0].code).toEqual(0);
      expect(res.body.data[0].before_balance).toEqual(1000);
      expect(res.body.data[0].balance).toEqual(1500);
    });
  });

  describe('POST /v1/api/seamless/pushbetdata', () => {
    it('should push bet data successfully', async () => {
      const request_time = Math.floor(Date.now() / 1000).toString();
      const sign = generateSign('ABCD', request_time, 'pushbetdata');
      
      const res = await request(app)
        .post('/v1/api/seamless/pushbetdata')
        .send({
          operator_code: 'ABCD',
          request_time,
          sign,
          wagers: [
            {
              member_account: 'testuser123',
              bet_amount: 10,
              valid_bet_amount: 10,
              prize_amount: 10,
              wager_type: 'NORMAL',
              wager_code: 'wager123',
              wager_status: 'SETTLED',
              round_id: '1',
              channel_code: 'gscp',
              game_type: 'POKER',
              game_code: 'poker1',
              settled_at: 1234567890,
              created_at: 1234567890,
              product_code: 1001,
              currency: 'CNY'
            }
          ]
        });
        
      expect(res.statusCode).toEqual(200);
      expect(res.body.code).toEqual(0);
    });
  });
});
