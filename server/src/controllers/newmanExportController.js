const catchAsync = require('../utils/catchAsync');

class NewmanExportController {
  constructor(newmanExportService) {
    this.newmanExportService = newmanExportService;
    this.getNewmanCollection = catchAsync(this.getNewmanCollection.bind(this));
  }

  async getNewmanCollection(req, res, next) {
    const { testCaseIds, environmentId, exportType } = req.body;
    const userEmail = req.user.email; // Assuming user email is available from authentication

    if (exportType === 'download') {
      const collectionJson = await this.newmanExportService.getNewmanCollectionJson(testCaseIds, environmentId, userEmail);
      res.setHeader('Content-Disposition', 'attachment; filename=newman_collection.json');
      res.setHeader('Content-Type', 'application/json');
      return res.status(200).send(collectionJson);
    } else {
      const collectionFilePath = await this.newmanExportService.generateNewmanCollection(testCaseIds, environmentId, userEmail);
      return res.status(200).json({ message: 'Newman collection generated and saved successfully.', path: collectionFilePath });
    }
  }
}

module.exports = NewmanExportController;
