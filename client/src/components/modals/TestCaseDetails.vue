<template>
  <div class="request-list">
    <div v-for="req in details.requests" :key="req.nodeId" class="request-block">
      <span class="name">{{ req.name }}</span>
      <button @click.stop="$emit('run-single', { testCaseId: details.testCaseId, testCaseElementId: req.id }); console.log('[TestCaseDetails] Emitting run-single', { testCaseId: details.testCaseId, testCaseElementId: req.id });" class="play-button">&#9658;</button>
      <div class="details-block">
        <div v-if="req.children.requestName" class="detail-item">
          <strong>Request Name:</strong>
          <span>{{ req.children.requestName.name }}</span>
        </div>
        <div v-if="req.children.headers.length > 0" class="detail-item">
          <strong>Headers:</strong>
          <span v-for="(h, i) in req.children.headers" :key="i">{{ h.name }}<span v-if="i < req.children.headers.length - 1">, </span></span>
        </div>
        <div v-if="req.children.body" class="detail-item">
          <strong>Body:</strong>
          <span>{{ req.children.body.name }}</span>
        </div>
        <div v-if="req.children.preScripts.length > 0" class="detail-item">
          <strong>Pre-scripts:</strong>
          <span v-for="(s, i) in req.children.preScripts" :key="i">{{ s.name }}<span v-if="i < req.children.preScripts.length - 1">, </span></span>
        </div>
        <div v-if="req.children.postScripts.length > 0" class="detail-item">
          <strong>Post-scripts:</strong>
          <span v-for="(s, i) in req.children.postScripts" :key="i">{{ s.name }}<span v-if="i < req.children.postScripts.length - 1">, </span></span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  details: {
    type: Object,
    required: true,
  },
});

const emits = defineEmits(['run-single']);
</script>

<style scoped>
.request-list {
  padding-left: 20px;
}

.request-block {
  margin-bottom: 10px;
}

.name {
  font-weight: bold;
}

.details-block {
  background-color: #f9f9f9;
  border: 1px solid #eee;
  border-radius: 4px;
  padding: 10px;
  margin-left: 20px;
}

.detail-item {
  padding: 2px 0;
  font-size: 0.9rem;
}

.detail-item strong {
  margin-right: 8px;
}
</style>