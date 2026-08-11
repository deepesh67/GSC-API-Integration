const SUCCESS = 0;
const INVALID_PARAM = 1000;
const NOT_FOUND = 1005;

exports.launchGame = (req, res) => {
  const { operator_code, member_account, password, currency, product_code, game_type, platform } = req.body;

  if (!operator_code || !member_account || !password || !currency || !product_code || !game_type || !platform) {
    return res.status(400).json({ code: INVALID_PARAM, message: "Missing required parameters" });
  }

  // Mock successful response
  res.json({
    code: SUCCESS,
    message: "success",
    data: {
      game_url: `https://mock.gsimw.com/game?token=mocktoken123&player=${member_account}`
    }
  });
};

exports.getWagerList = (req, res) => {
  const { start, end } = req.query;

  if (!start || !end) {
    return res.status(400).json({ code: INVALID_PARAM, message: "Missing start or end timestamp" });
  }

  res.json({
    code: SUCCESS,
    message: "success",
    data: [
      {
        wager_code: "WAGER_9991",
        member_account: "testuser123",
        bet_amount: 10,
        valid_bet_amount: 10,
        prize_amount: 20,
        wager_type: "NORMAL",
        wager_status: "SETTLED",
        product_code: 1001,
        created_at: Number(start) + 1000,
        settled_at: Number(start) + 2000
      },
      {
        wager_code: "WAGER_9992",
        member_account: "testuser123",
        bet_amount: 50,
        valid_bet_amount: 50,
        prize_amount: 0,
        wager_type: "NORMAL",
        wager_status: "SETTLED",
        product_code: 1002,
        created_at: Number(start) + 3000,
        settled_at: Number(start) + 4000
      }
    ]
  });
};

exports.getWagerDetail = (req, res) => {
  const { id } = req.params;

  if (id === 'notfound') {
    return res.status(404).json({ code: NOT_FOUND, message: "Wager not found" });
  }

  res.json({
    code: SUCCESS,
    message: "success",
    data: {
      wager_code: id,
      member_account: "testuser123",
      bet_amount: 100,
      valid_bet_amount: 100,
      prize_amount: 150,
      wager_type: "NORMAL",
      wager_status: "SETTLED",
      product_code: 1001,
      game_code: "SLOT_01",
      created_at: Date.now() - 50000,
      settled_at: Date.now() - 10000
    }
  });
};

exports.getGameList = (req, res) => {
  const { product_code } = req.query;

  if (!product_code) {
    return res.status(400).json({ code: INVALID_PARAM, message: "Missing product_code" });
  }

  if (product_code === '9999') {
    return res.json({ code: SUCCESS, message: "success", data: [] });
  }

  res.json({
    code: SUCCESS,
    message: "success",
    data: [
      {
        game_code: "GAME01",
        game_type: "SLOT",
        game_name: "Mock Slot Game 1",
        product_code: parseInt(product_code)
      },
      {
        game_code: "GAME02",
        game_type: "POKER",
        game_name: "Mock Poker Game",
        product_code: parseInt(product_code)
      }
    ]
  });
};

exports.getGameHistory = (req, res) => {
  const { wager_code } = req.params;

  if (wager_code === 'notfound') {
    return res.status(404).json({ code: NOT_FOUND, message: "History not found" });
  }

  res.json({
    code: SUCCESS,
    message: "success",
    data: {
      wager_code: wager_code,
      replay_url: `https://mock.gsimw.com/replay/${wager_code}`,
      history_text: "Player spun and won 150."
    }
  });
};

exports.getProductList = (req, res) => {
  res.json({
    code: SUCCESS,
    message: "success",
    data: [
      {
        product_code: 1001,
        product_name: "Mock Provider A"
      },
      {
        product_code: 1002,
        product_name: "Mock Provider B"
      }
    ]
  });
};

exports.turnOnSuperLobby = (req, res) => {
  const { operator_code, member_account, currency, platform, operator_lobby_url } = req.body;

  if (!operator_code || !member_account || !currency || !platform || !operator_lobby_url) {
    return res.status(400).json({ code: INVALID_PARAM, message: "Missing required parameters" });
  }

  res.json({
    code: SUCCESS,
    message: "success",
    data: {
      lobby_url: `https://mock.gsimw.com/superlobby?token=mocklobby123&player=${member_account}&return_url=${encodeURIComponent(operator_lobby_url)}`
    }
  });
};
