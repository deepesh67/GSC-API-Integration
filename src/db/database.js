const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath =
  process.env.NODE_ENV === 'test'
    ? ':memory:'
    : path.resolve(__dirname, '../../database.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('SQLite database connected');

    db.run('PRAGMA foreign_keys = ON;', (err) => {
      if (err) {
        console.error('Foreign key error:', err.message);
      }
    });
  }
});

// ------------------------------------
// RUN QUERY
// ------------------------------------
const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) {
        reject(err);
        return;
      }

      resolve({
        id: this.lastID,
        changes: this.changes,
      });
    });
  });
};

// ------------------------------------
// GET ONE ROW
// ------------------------------------
const get = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
        return;
      }

      resolve(row);
    });
  });
};

// ------------------------------------
// GET ALL ROWS
// ------------------------------------
const all = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }

      resolve(rows);
    });
  });
};

// ------------------------------------
// INITIALIZE DATABASE
// ------------------------------------
const initDb = async () => {
  try {
    // --------------------------------
    // PLAYERS TABLE
    // --------------------------------
    await run(`
      CREATE TABLE IF NOT EXISTS players (
        member_account TEXT PRIMARY KEY,
        balance REAL NOT NULL DEFAULT 0
      )
    `);

    // --------------------------------
    // WALLET TRANSACTIONS TABLE
    // --------------------------------
    await run(`
      CREATE TABLE IF NOT EXISTS wallet_transactions (
        id TEXT PRIMARY KEY,
        member_account TEXT NOT NULL,
        amount REAL NOT NULL,
        action TEXT NOT NULL,
        currency TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (member_account)
        REFERENCES players(member_account)
      )
    `);

    // --------------------------------
    // WAGERS TABLE
    // --------------------------------
    await run(`
      CREATE TABLE IF NOT EXISTS wagers (
        wager_code TEXT PRIMARY KEY,
        member_account TEXT NOT NULL,
        bet_amount REAL NOT NULL,
        valid_bet_amount REAL NOT NULL,
        prize_amount REAL NOT NULL,

        wager_type TEXT,
        wager_status TEXT,
        round_id TEXT,
        channel_code TEXT,
        game_type TEXT,
        game_code TEXT,

        settled_at INTEGER,
        created_at INTEGER,
        product_code INTEGER,
        currency TEXT
      )
    `);

    // --------------------------------
    // TEST USER
    // --------------------------------
    const player = await get(
      `
      SELECT member_account
      FROM players
      WHERE member_account = ?
      `,
      ['testuser123']
    );

    // If testuser123 doesn't exist, create it
    if (!player) {
      await run(
        `
        INSERT INTO players (
          member_account,
          balance
        )
        VALUES (?, ?)
        `,
        ['testuser123', 1000]
      );

      console.log('Test user created: testuser123');
    } else {
      console.log('Test user already exists: testuser123');
    }

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
};

module.exports = {
  db,
  run,
  get,
  all,
  initDb,
};