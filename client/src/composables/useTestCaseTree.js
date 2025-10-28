import { computed } from 'vue';

export function useTestCaseTree(testCases, elements, instances, filterText, selectedFilterTypes) {
  //console.log('useTestCaseTree: selectedFilterTypes:', selectedFilterTypes);
  const tree = computed(() => {
    if (!testCases.value?.length || !elements.value?.length || !instances.value?.length) {
      return [];
    }

    const elementsMap = new Map(elements.value.map(el => [el.id, el]));
    const instancesMap = new Map(instances.value.map(inst => [inst.id, inst]));
    const collection = { item: [] };

    const sortedTestCases = [...testCases.value].sort((a, b) => b.name.localeCompare(a.name));

    for (const testCase of sortedTestCases) {
      let currentParentItem = collection;

      const sortedTcElements = [...testCase.elements].sort((a, b) => a.sequenceNumber - b.sequenceNumber);
      
      for (const testCaseElement of sortedTcElements) {
        const fullElement = elementsMap.get(testCaseElement.nodeId);
        if (!fullElement) continue;

        if (fullElement.type === 'folder') {
          const folderName = fullElement.data?.instanceName || 'Folder'; // Fallback to generic 'Folder'
          let folderItem = currentParentItem.item.find(item => item.name === folderName && item.type === 'folder');
          if (!folderItem) {
            folderItem = {
              id: fullElement.id,
              name: folderName,
              type: 'folder',
              item: [],
            };
            currentParentItem.item.push(folderItem);
          }
          currentParentItem = folderItem;
        }
      }

      const testCaseNode = {
        id: testCase._id,
        name: testCase.name,
        type: 'test-case',
        requests: testCase.elements
          .map(el => {
            const fullEl = elementsMap.get(el.nodeId);
            if (!fullEl || fullEl.type !== 'request' || !fullEl.instanceId) return null;

            const instance = instancesMap.get(fullEl.instanceId);
            if (!instance) return null;

            const requestChildren = {
              requestName: null,
              headers: [],
              body: null,
              preScripts: [],
              postScripts: [],
            };

            if (el.elements && el.elements.length > 0) {
              for (const child of el.elements) {
                const childElement = elementsMap.get(child.nodeId);
                if (!childElement || !childElement.instanceId) continue;
                
                const childInstance = instancesMap.get(childElement.instanceId);
                if (!childInstance) continue;

                switch (childElement.type) {
                  case 'request-name':
                    if (childInstance.name) requestChildren.requestName = { name: childInstance.name, instanceId: childInstance.id };
                    break;
                  case 'headers':
                    if (childInstance.name) requestChildren.headers.push({ name: childInstance.name, instanceId: childInstance.id }); // Add instanceId
                    break;
                  case 'body':
                    if (childInstance.name) requestChildren.body = { name: childInstance.name, instanceId: childInstance.id }; // Add instanceId
                    break;
                  case 'pre-script':
                    if (childInstance.name) requestChildren.preScripts.push({ name: childInstance.name, instanceId: childInstance.id }); // Add instanceId
                    break;
                  case 'post-script':
                    if (childInstance.name) requestChildren.postScripts.push({ name: childInstance.name, instanceId: childInstance.id }); // Add instanceId
                    break;
                }
              }
            }

            return {
              name: instance.name,
              method: instance.data?.method,
              sequenceNumber: el.sequenceNumber,
              nodeId: el.nodeId,
              id: el._id, // Add the unique ID of the test case element
              children: requestChildren,
            };
          })
          .filter(Boolean)
          .sort((a, b) => a.sequenceNumber - b.sequenceNumber),
      };
      
      if (!currentParentItem.item.some(i => i.id === testCaseNode.id)) {
         currentParentItem.item.push(testCaseNode);
      }
    }

    return collection.item;
  });

  const filteredTree = computed(() => {
    if (!filterText.value) {
      return tree.value; // No filter applied
    }

    const filterValue = filterText.value.toLowerCase();

    const filterNode = (node) => {
      // Filter logic for folders
      if (node.type === 'folder') {
        const children = node.item.map(filterNode).filter(Boolean);
        if (children.length > 0) {
          return { ...node, item: children };
        }
        return node.name.toLowerCase().includes(filterValue) ? node : null;
      }

      // Filter logic for test cases
      if (node.type === 'test-case') {
        const filteredRequests = node.requests.filter(req => {
          // If no filter types are selected, or if filterText is empty, all requests pass
          if (selectedFilterTypes.value.length === 0 && !filterValue) {
            return true;
          }

          // Check if any of the selected filter types match
          return selectedFilterTypes.value.some(filterType => {
            switch (filterType) {
              case 'requestName':
                return req.name.toLowerCase().includes(filterValue);
              case 'requestHasHeaders':
                return req.children.headers.some(h => h.name.toLowerCase().includes(filterValue));
              case 'requestHasBody':
                return req.children.body && instancesMap.get(req.children.body.instanceId)?.data?.content.toLowerCase().includes(filterValue);
              case 'requestHasPreScripts':
                return req.children.preScripts.some(s => instancesMap.get(s.instanceId)?.data?.content.toLowerCase().includes(filterValue));
              case 'requestHasPostScripts':
                return req.children.postScripts.some(s => instancesMap.get(s.instanceId)?.data?.content.toLowerCase().includes(filterValue));
              case 'requestHasCodeBlock':
                return [...req.children.preScripts, ...req.children.postScripts].some(s => {
                  const scriptInstance = instancesMap.get(s.instanceId);
                  if (scriptInstance?.data?.blocks) {
                    return scriptInstance.data.blocks.some(block => {
                      if (block.type === 'code-block' && block.codeBlockId) {
                        const codeBlockInstance = instancesMap.get(block.codeBlockId);
                        return codeBlockInstance?.data?.content.toLowerCase().includes(filterValue);
                      }
                      return false;
                    });
                  }
                  return false;
                });
              default:
                return false;
            }
          });
        });

        if (filteredRequests.length > 0) {
          return { ...node, requests: filteredRequests };
        }
        return null;
      }
      return null;
    };

    return tree.value.map(filterNode).filter(Boolean);
  });

  return { tree: filteredTree };
}
