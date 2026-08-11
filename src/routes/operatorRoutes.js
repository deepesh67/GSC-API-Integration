const express = require('express');
const router = express.Router();
const operatorController = require('../controllers/operatorController');

// 1. Launch Game
router.post('/launch-game', operatorController.launchGame);

// 2. Wager List
router.get('/wagers', operatorController.getWagerList);

// 3. Wager Detail
router.get('/wagers/:id', operatorController.getWagerDetail);

// 4. Game List
router.get('/provider-games', operatorController.getGameList);

// 5. Game History
router.get('/:wager_code/game-history', operatorController.getGameHistory);

// 6. Product List
router.get('/available-products', operatorController.getProductList);

// 7. Turn On Super Lobby
router.post('/superlobby/launch', operatorController.turnOnSuperLobby);

module.exports = router;
