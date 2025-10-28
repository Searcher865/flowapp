const express = require('express');
const environmentController = require('../controllers/environmentController');

const router = express.Router();

router
  .route('/')
  .get(environmentController.getAllEnvironments)
  .post(environmentController.createEnvironment);

router.post('/import', environmentController.uploadFile, environmentController.importEnvironment);

router
  .route('/:id')
  .delete(environmentController.deleteEnvironment)
  .put(environmentController.updateEnvironment);

router.get('/:id/export', environmentController.exportEnvironment);

module.exports = router;
