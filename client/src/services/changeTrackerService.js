import { useFlowApiStore } from '../stores/flowApiStore';
import { useInteractionStore } from '../stores/interactionStore';
import socketService from './socketService'; // Import socketService

const COMMIT_INTERVAL = 1500; // Commit changes every 1.5 seconds

class ChangeTrackerService {
  constructor() {
    this.pendingChanges = new Map();
    this.commitTimer = null;
  }

  addChange(elementId, properties) {
    // Get existing data or initialize if it's the first change for this element.
    const existingData = this.pendingChanges.get(elementId) || {};

    // Merge new properties into the pending data.
    const newData = { ...existingData, ...properties };

    // Store the updated data.
    this.pendingChanges.set(elementId, newData);

    // If no commit timer is running, start one.
    if (!this.commitTimer) {
      this.commitTimer = setTimeout(() => {
        this._commitAllChanges();
      }, COMMIT_INTERVAL);
    }
  }

  _commitAllChanges() {
    if (this.pendingChanges.size === 0) {
      this.commitTimer = null;
      return;
    }

    const apiStore = useFlowApiStore();
    const interactionStore = useInteractionStore();
    interactionStore.isCommitting = true;

    // Create a batch of all pending changes
    const changesToCommit = Array.from(this.pendingChanges.entries()).map(([id, data]) => ({ id, ...data }));
    
    // Clear pending changes immediately
    this.pendingChanges.clear();

    // Reset the timer
    clearTimeout(this.commitTimer);
    this.commitTimer = null;

    // Use a hypothetical batch update endpoint if available, otherwise loop.
    // For now, we'll loop and send updates one by one.
    // A batch update would be more efficient: apiStore.updateElements(changesToCommit)
    const commitPromises = changesToCommit.map(change => {
      const { id, ...dataToCommit } = change;
      return apiStore.updateElement(id, dataToCommit)
        .then(() => {
          socketService.sendMessage({
            type: 'elementUpdated',
            payload: { id, ...dataToCommit },
          });
        })
        .catch(error => {
          console.error(`[ChangeTracker] Failed to commit change for ${id}:`, error);
          // Optional: Re-queue failed changes
          // this.addChange(id, dataToCommit); 
        });
    });

    Promise.allSettled(commitPromises).finally(() => {
      // Release the lock only after all current commits are done.
      // If new changes came in while committing, a new timer would have already started.
      if (!this.commitTimer) {
        interactionStore.isCommitting = false;
      }
    });
  }

  hasPendingChange(elementId) {
    return this.pendingChanges.has(elementId);
  }

  getPendingData(elementId) {
    return this.pendingChanges.get(elementId) || {};
  }

  hasAnyPendingChanges() {
    return this.pendingChanges.size > 0;
  }

  commitChangeNow(elementId) {
    // This function might need adjustment based on the new batching logic.
    // For now, it can trigger a commit for all pending changes.
    this._commitAllChanges();
  }
}

// Export a singleton instance of the service
const changeTrackerService = new ChangeTrackerService();
export default changeTrackerService;
