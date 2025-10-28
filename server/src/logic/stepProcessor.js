const Element = require('../models/elementModel');
const TestCase = require('../models/testCaseModel');

// Define MarkerType locally as it's used for creating step elements
const MarkerType = {
  ArrowClosed: 'arrowclosed',
  // Add other marker types if needed by the backend
};

async function processSteps(testCase, flowId) {
  const oldStepIds = testCase.steps ? testCase.steps.map(id => id.toString()) : [];
  const newStepIds = new Set();
  const newlyCreatedSteps = [];

  // Recursive helper to process elements at each level
  const processElementsList = async (elementsContainer) => {
    if (!elementsContainer) return;

    const combinedElements = [
      ...(elementsContainer.folderElements || []),
      ...(elementsContainer.testcaseElements || []),
    ];

    if (combinedElements.length < 1) return; // No elements to process at this level

    const sortedElements = combinedElements.sort((a, b) => a.sequenceNumber - b.sequenceNumber);

    // Process all source-target pairs at the current level
    for (let i = 0; i < sortedElements.length - 1; i++) {
      const sourceElement = sortedElements[i];
      const targetElement = sortedElements[i + 1];

      // Check if sequence numbers are consecutive
      if (targetElement.sequenceNumber === sourceElement.sequenceNumber + 1) {
        const sourceNodeId = sourceElement.nodeId.toString();
        const targetNodeId = targetElement.nodeId.toString();

        let step = await Element.findOne({
          type: 'step',
          source: sourceNodeId,
          target: targetNodeId,
          flowId: flowId,
        }).lean();

        if (!step) {
          // Create a new step if it's not found
          step = await Element.create({
            flowId: flowId,
            type: 'step',
            source: sourceNodeId,
            target: targetNodeId,
            markerEnd: { type: MarkerType.ArrowClosed, color: '#ff8a80', width: 37.5, height: 37.5 },
            zIndex: 1000,
          });
          newlyCreatedSteps.push({
            id: step._id.toString(),
            source: step.source,
            target: step.target,
          });
        }
        newStepIds.add(step._id.toString());
      }
    }

    // Recursively process nested elements for all elements in the current list
    for (const el of sortedElements) {
      if (el.elements) {
        await processElementsList(el.elements);
      }
    }
  };

  // Start processing from the top-level elements
  if (testCase.elements) {
    await processElementsList(testCase.elements);
  }

  // Determine steps to be deleted
  const stepsForFurtherProcessing = oldStepIds.filter(oldId => !newStepIds.has(oldId));
  const deletedSteps = [];

  for (const stepId of stepsForFurtherProcessing) {
    // Check if this step is used in any other test case
    const otherTestCases = await TestCase.find({ _id: { $ne: testCase._id }, steps: stepId });
    if (otherTestCases.length === 0) {
      // If not used in any other test case, delete it from Elements
      const deletedStep = await Element.findByIdAndDelete(stepId).lean(); // Fetch to get source/target
      if (deletedStep) {
        deletedSteps.push({
          id: deletedStep._id.toString(),
          source: deletedStep.source,
          target: deletedStep.target,
        });
      }
    }
  }

  // Update the testCase document's steps field with the new list
  testCase.steps = Array.from(newStepIds);
  await testCase.save();

  return { newlyCreatedSteps, deletedSteps };
}

module.exports = processSteps;
