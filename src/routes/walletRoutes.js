const express = require('express');
const router = express.Router();
const walletController = require('../controllers/walletController');

router.post('/balance', walletController.balance);
router.post('/withdraw', walletController.withdraw);
router.post('/deposit', walletController.deposit);
router.post('/pushbetdata', walletController.pushBetData);

module.exports = router;
