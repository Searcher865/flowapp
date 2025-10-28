import axiosInstance from './axios';

class ApiService {
  async findOrCreateFlow(name) {
    const response = await axiosInstance.post('/flows/find-or-create', { name });
    return response.data;
  }

  getElementsByViewport(flowId, viewport, includeChildren) {
    const params = { flowId, ...viewport, includeChildren };
    return axiosInstance.get('/elements/viewport', { params }).then(res => res.data);
  }

  getElementsOfType(flowId, types) {
    return axiosInstance.get('/elements/by-type', { params: { flowId, types } }).then(res => res.data);
  }

  getElementsByTypes(flowId, types) {
    return axiosInstance.post('/elements/by-types', { flowId, types }).then(res => res.data);
  }

  getEdgesForNodes(flowId, nodeIds) {
    return axiosInstance.post('/elements/edges-for-nodes', { flowId, nodeIds }).then(res => res.data);
  }

  getElementsByInstanceId(instanceId) {
    return axiosInstance.get(`/elements/by-instance/${instanceId}`).then(res => res.data);
  }

  getAncestors(elementId) {
    return axiosInstance.get(`/elements/${elementId}/ancestors`).then(res => res.data);
  }

  fetchChildrenByParentId(parentId) {
    return axiosInstance.get(`/elements/children/${parentId}?_=${new Date().getTime()}`).then(res => res.data);
  }

  createElement(elementData) {
    return axiosInstance.post('/elements', elementData).then(res => res.data);
  }

  updateElement(id, updateData) {
    return axiosInstance.put(`/elements/${id}`, updateData).then(res => res.data);
  }

  deleteElement(id) {
    return axiosInstance.delete(`/elements/${id}`).then(res => res.data);
  }

  deleteElements(flowId, ids) {
    return axiosInstance.delete('/elements', { data: { flowId, ids } }).then(res => res.data);
  }

  getInstances(query) {
    return axiosInstance.get('/instances', { params: query }).then(res => res.data);
  }

  getInstancesByIds(ids) {
    return axiosInstance.get('/instances', { params: { ids } }).then(res => res.data);
  }

  createInstance(instanceData) {
    return axiosInstance.post('/instances', instanceData).then(res => res.data);
  }

  updateInstance(id, updateData) {
    return axiosInstance.put(`/instances/${id}`, updateData).then(res => res.data);
  }

  deleteInstance(id) {
    return axiosInstance.delete(`/instances/${id}`).then(res => res.data);
  }

  getInstance(id) {
    return axiosInstance.get(`/instances/${id}`).then(res => res.data);
  }

  getTestCase(id) {
    return axiosInstance.get(`/testcases/${id}`).then(res => res.data);
  }

  getTestCaseDetails(id) {
    return axiosInstance.get(`/testcases/${id}/details`).then(res => res.data);
  }

  getAllTestCases() {
    return axiosInstance.get('/testcases').then(res => res.data);
  }

  createTestCase(testCaseData) {
    return axiosInstance.post('/testcases', testCaseData).then(res => res.data);
  }

  updateTestCase(id, updateData) {
    return axiosInstance.patch(`/testcases/${id}`, updateData).then(res => res.data);
  }

  deleteTestCase(id) {
    return axiosInstance.delete(`/testcases/${id}`).then(res => res.data);
  }

  duplicateTestCase(id) {
    return axiosInstance.post(`/testcases/${id}/duplicate`).then(res => res.data);
  }

  addNodeToTestCase(testCaseId, nodeId, chosenParentSequenceNumber = null) {
    return axiosInstance.post(`/testcases/${testCaseId}/nodes`, { nodeId, chosenParentSequenceNumber }).then(res => res.data);
  }

  removeElementById(testCaseId, elementId) {
    return axiosInstance.delete(`/testcases/${testCaseId}/elements/${elementId}`).then(res => res.data);
  }

  editElementById(testCaseId, elementId, newNumber) {
    return axiosInstance.patch(`/testcases/${testCaseId}/elements/${elementId}`, { newNumber }).then(res => res.data);
  }

  generateEdgesForTestCase(testCaseId) {
    return axiosInstance.post(`/testcases/${testCaseId}/generate-edges`).then(res => res.data);
  }

  getTestCasesByElementId(elementId) {
    return axiosInstance.get(`/testcases/by-element/${elementId}`).then(res => res.data);
  }

  getTestCasesByInstanceId(instanceId) {
    return axiosInstance.get(`/testcases/by-instance/${instanceId}`).then(res => res.data);
  }

  getTestCasesByEdgeId(edgeId) {
    return axiosInstance.get(`/testcases/by-edge/${edgeId}`).then(res => res.data);
  }

  getPostmanCollection() {
    return axiosInstance.get('/export/postman').then(res => res.data);
  }

  getAllElements(flowId, params) {
    return axiosInstance.get(`/elements/all/${flowId}`, { params }).then(res => res.data);
  }

  runCollection(environmentId, globalsEnvironmentId, socketId, testCaseIds) {
    return axiosInstance.post('/runner/run-collection', { environmentId, globalsEnvironmentId, socketId, testCaseIds }).then(res => res.data);
  }

  prepareSingleRequest({ testCaseId, testCaseElementId }) {
    return axiosInstance.post('/runner/prepare-single-request', { testCaseId, testCaseElementId }).then(res => res.data);
  }

  runSingleRequest(payload) {
    return axiosInstance.post('/runner/run-single-request', payload).then(res => res.data);
  }

  getAllInstances() {
    return axiosInstance.get('/instances/all').then(res => res.data);
  }

  getAllEnvironments(type) {
    return axiosInstance.get('/environments', { params: { type } }).then(res => res.data);
  }

  createEnvironment(name, type) {
    return axiosInstance.post('/environments', { name, type }).then(res => res.data);
  }

  deleteEnvironment(id) {
    return axiosInstance.delete(`/environments/${id}`).then(res => res.data);
  }

  updateEnvironment(id, values) {
    return axiosInstance.put(`/environments/${id}`, { values }).then(res => res.data);
  }

  exportEnvironment(id) {
    return axiosInstance.get(`/environments/${id}/export`).then(res => res.data);
  }

  async importEnvironment(file) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosInstance.post('/environments/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  stopRun(socketId) {
    return axiosInstance.post('/runner/stop', { socketId }).then(res => res.data);
  }

  getTestCaseTreeRoots() {
    return axiosInstance.get('/test-case-tree-levels/roots').then(res => res.data);
  }

  getTestCaseTreeChildrenByHash(parentHash) {
    return axiosInstance.get(`/test-case-tree-levels/by-parent-hash/${parentHash}`).then(res => res.data);
  }

  getTestCaseTreeForElement(elementId) {
    return axiosInstance.get(`/elements/${elementId}/test-case-tree/roots`).then(res => res.data);
  }

  getTestCaseTreeChildrenForElement(elementId, parentHash) {
    return axiosInstance.get(`/elements/${elementId}/test-case-tree/by-parent-hash/${parentHash}/children`).then(res => res.data);
  }

  getTestCaseTreeByInstance(instanceId) {
    return axiosInstance.get(`/instances/${instanceId}/test-case-tree`).then(res => res.data);
  }

  getTestCaseTreeChildrenByInstance(instanceId, parentHash) {
    return axiosInstance.get(`/instances/${instanceId}/test-case-tree/by-parent-hash/${parentHash}/children`).then(res => res.data);
  }

  getPostmanCollectionForDownload() {
    return axiosInstance.get('/export/postman-collection').then(res => res.data);
  }

  prepareNewmanCollection(testCaseIds = [], environmentId, exportType) {
    return axiosInstance.post('/newman-export', { testCaseIds, environmentId, exportType }).then(res => res.data);
  }
}

export default new ApiService();
