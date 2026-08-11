const { verifyWalletSignature } = require('../utils/gscSignature');
const { db, run, get } = require('../db/database');

// Error codes
const SUCCESS = 0;
const INVALID_MEMBER = 1000;
const INSUFFICIENT_BALANCE = 1001;
const DUPLICATE_TRANSACTION = 1003;
const INVALID_SIGNATURE = 1004;
const INTERNAL_ERROR = 999;

const validateSignature = (req, action) => {
  const { operator_code, request_time, sign } = req.body;
  const secret = process.env.GSC_SECRET_KEY;
  if (!verifyWalletSignature(operator_code, request_time, action, secret, sign)) {
    return false;
  }
  return true;
};

exports.balance = async (req, res) => {
  try {
    if (!validateSignature(req, 'getbalance')) {
      return res.json({
        data: req.body.batch_requests.map(br => ({
          member_account: br.member_account,
          product_code: br.product_code,
          balance: 0,
          code: INVALID_SIGNATURE,
          message: "API signature is invalid"
        }))
      });
    }

    const { batch_requests } = req.body;
    const responseData = [];

    for (const reqItem of batch_requests) {
      const player = await get('SELECT balance FROM players WHERE member_account = ?', [reqItem.member_account]);
      
      if (!player) {
        responseData.push({
          member_account: reqItem.member_account,
          product_code: reqItem.product_code,
          balance: 0,
          code: INVALID_MEMBER,
          message: "API member does not exist"
        });
      } else {
        responseData.push({
          member_account: reqItem.member_account,
          product_code: reqItem.product_code,
          balance: player.balance,
          code: SUCCESS,
          message: "success"
        });
      }
    }

    res.json({ data: responseData });
  } catch (error) {
    console.error(error);
    res.status(500).json({ code: INTERNAL_ERROR, message: "Internal Server Error" });
  }
};

exports.withdraw = async (req, res) => {
  try {
    if (!validateSignature(req, 'withdraw')) {
      return res.json({
        data: req.body.batch_requests.map(br => ({
          member_account: br.member_account,
          product_code: br.product_code,
          before_balance: 0,
          balance: 0, // In response it's balance or Balance? Documentation says balance.
          code: INVALID_SIGNATURE,
          message: "API signature is invalid"
        }))
      });
    }

    const { batch_requests, currency } = req.body;
    const responseData = [];

    for (const reqItem of batch_requests) {
      const { member_account, product_code, transactions } = reqItem;
      let player = await get('SELECT balance FROM players WHERE member_account = ?', [member_account]);
      
      if (!player) {
        responseData.push({
          member_account,
          product_code,
          before_balance: 0,
          balance: 0,
          code: INVALID_MEMBER,
          message: "API member does not exist"
        });
        continue;
      }

      // SQLite doesn't natively support full nested transactions easily with sqlite3 module, 
      // but we will do simple sequential updates and duplicate checks safely.
      let beforeBalance = player.balance;
      let currentBalance = player.balance;
      let hasError = false;
      let errorData = null;

      for (const tx of transactions) {
        const { id, action, amount } = tx;

        // Duplicate check
        const existingTx = await get('SELECT * FROM wallet_transactions WHERE id = ?', [id]);
        if (existingTx) {
          hasError = true;
          errorData = {
            member_account,
            product_code,
            before_balance: beforeBalance,
            balance: currentBalance,
            code: DUPLICATE_TRANSACTION,
            message: "Duplicate API transactions"
          };
          break; // documentation implies duplicate tx id returns error or skips. We'll return 1003.
        }

        if (currentBalance < amount) {
          hasError = true;
          errorData = {
            member_account,
            product_code,
            before_balance: beforeBalance,
            balance: currentBalance,
            code: INSUFFICIENT_BALANCE,
            message: "API member balance is insufficient"
          };
          break;
        }

        currentBalance -= Number(amount);
        
        // Insert tx
        await run(`INSERT INTO wallet_transactions (id, member_account, amount, action, currency) VALUES (?, ?, ?, ?, ?)`,
          [id, member_account, amount, action, currency]);
        
        // Update balance
        await run(`UPDATE players SET balance = ? WHERE member_account = ?`, [currentBalance, member_account]);
      }

      if (hasError) {
        responseData.push(errorData);
      } else {
        responseData.push({
          member_account,
          product_code,
          before_balance: beforeBalance,
          balance: currentBalance, // PDF shows "Balance" sometimes and "balance" sometimes. We'll use balance.
          code: SUCCESS,
          message: ""
        });
      }
    }

    res.json({ data: responseData });
  } catch (error) {
    console.error(error);
    res.status(500).json({ code: INTERNAL_ERROR, message: "Internal Server Error" });
  }
};

exports.deposit = async (req, res) => {
  try {
    if (!validateSignature(req, 'deposit')) {
      return res.json({
        data: req.body.batch_requests.map(br => ({
          member_account: br.member_account,
          product_code: br.product_code,
          before_balance: 0,
          balance: 0,
          code: INVALID_SIGNATURE,
          message: "API signature is invalid"
        }))
      });
    }

    const { batch_requests, currency } = req.body;
    const responseData = [];

    for (const reqItem of batch_requests) {
      const { member_account, product_code, transactions } = reqItem;
      let player = await get('SELECT balance FROM players WHERE member_account = ?', [member_account]);
      
      if (!player) {
        responseData.push({
          member_account,
          product_code,
          before_balance: 0,
          balance: 0,
          code: INVALID_MEMBER,
          message: "API member does not exist"
        });
        continue;
      }

      let beforeBalance = player.balance;
      let currentBalance = player.balance;
      let hasError = false;
      let errorData = null;

      for (const tx of transactions) {
        const { id, action, amount } = tx;

        const existingTx = await get('SELECT * FROM wallet_transactions WHERE id = ?', [id]);
        
        if (existingTx) {
          hasError = true;
          errorData = {
            member_account,
            product_code,
            before_balance: beforeBalance,
            balance: currentBalance,
            code: DUPLICATE_TRANSACTION,
            message: "Duplicate API transactions"
          };
          break;
        }

        currentBalance += Number(amount);
        
        await run(`INSERT INTO wallet_transactions (id, member_account, amount, action, currency) VALUES (?, ?, ?, ?, ?)`,
          [id, member_account, amount, action, currency]);
        
        await run(`UPDATE players SET balance = ? WHERE member_account = ?`, [currentBalance, member_account]);
      }

      if (hasError) {
        responseData.push(errorData);
      } else {
        responseData.push({
          member_account,
          product_code,
          before_balance: beforeBalance,
          balance: currentBalance,
          code: SUCCESS,
          message: ""
        });
      }
    }

    res.json({ data: responseData });
  } catch (error) {
    console.error(error);
    res.status(500).json({ code: INTERNAL_ERROR, message: "Internal Server Error" });
  }
};

exports.pushBetData = async (req, res) => {
  try {
    if (!validateSignature(req, 'pushbetdata')) {
      return res.json({ code: INVALID_SIGNATURE, message: "API signature is invalid" });
    }

    const { wagers } = req.body;

    for (const wager of wagers) {
      // Upsert wager data
      const existing = await get('SELECT * FROM wagers WHERE wager_code = ?', [wager.wager_code]);
      
      if (!existing) {
        await run(
          `INSERT INTO wagers (
            wager_code, member_account, bet_amount, valid_bet_amount, prize_amount, 
            wager_type, wager_status, round_id, channel_code, game_type, game_code, 
            settled_at, created_at, product_code, currency
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            wager.wager_code, wager.member_account, wager.bet_amount, wager.valid_bet_amount, wager.prize_amount,
            wager.wager_type, wager.wager_status, wager.round_id, wager.channel_code, wager.game_type, wager.game_code,
            wager.settled_at, wager.created_at, wager.product_code, wager.currency
          ]
        );
      } else {
        // Update existing wager (e.g. status changes from BET to SETTLED)
        await run(
          `UPDATE wagers SET wager_status = ?, prize_amount = ?, settled_at = ? WHERE wager_code = ?`,
          [wager.wager_status, wager.prize_amount, wager.settled_at, wager.wager_code]
        );
      }
    }

    res.json({ code: SUCCESS, message: "success" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ code: INTERNAL_ERROR, message: "Internal Server Error" });
  }
};
