const catchAsync = require('../utils/catchAsync');
const exportService = require('../services/exportService');
const NewmanExportService = require('../services/newmanExportService');
const TestCaseTreeService = require('../services/testCaseTreeService');

const testCaseTreeService = new TestCaseTreeService();
const newmanExportService = new NewmanExportService(testCaseTreeService);

class ExportController {
  constructor() {
    this.exportPostmanCollection = catchAsync(this.exportPostmanCollection.bind(this));
    this.exportPostmanCollectionJSON = catchAsync(this.exportPostmanCollectionJSON.bind(this));
  }

  async exportPostmanCollection(req, res, next) {
    const postmanCollection = await exportService.generatePostmanCollection();
    
    // Set headers to prompt download
    res.setHeader('Content-Disposition', 'attachment; filename=collection.postman_collection.json');
    res.setHeader('Content-Type', 'application/json');
    
    res.status(200).json(postmanCollection);
  }

  async exportPostmanCollectionJSON(req, res, next) {
    const postmanCollection = await newmanExportService.generatePostmanCollectionJSON();
    
    res.setHeader('Content-Type', 'application/json');
    res.status(200).json(postmanCollection);
  }
}

module.exports = new ExportController();
