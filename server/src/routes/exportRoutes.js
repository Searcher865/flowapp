const express = require('express');
const exportController = require('../controllers/exportController');

const router = express.Router();

router.get('/postman', exportController.exportPostmanCollection);
router.get('/postman-collection', exportController.exportPostmanCollectionJSON);

module.exports = router;
