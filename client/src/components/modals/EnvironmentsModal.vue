<template>
  <Modal @close="$emit('close')">
    <template #header>
      <h2>Переменные Окружения</h2>
    </template>

    <div class="modal-content">
      <!-- Top Toolbar for Actions -->
      <div class="toolbar">
        <div class="buttons">
          <button @click="triggerFileInput">Импорт</button>
          <input type="file" ref="fileInput" @change="handleFileImport" accept=".json" style="display: none" />
          <button @click="handleExport" :disabled="isExportDisabled">Экспорт</button>
        </div>
      </div>
      <div v-if="error" class="error-message">{{ error }}</div>

      <!-- Tabs -->
      <div class="tabs">
        <button :class="{ active: activeTab === 'env' }" @click="activeTab = 'env'">ENV</button>
        <button :class="{ active: activeTab === 'globals' }" @click="activeTab = 'globals'">Globals</button>
      </div>

      <!-- ENV Tab Content -->
      <div v-if="activeTab === 'env'" class="tab-content">
        <div class="tab-toolbar">
          <div class="form-group">
            <label for="active-environment">Активное окружение:</label>
            <select id="active-environment" v-model="activeEnvironmentId" :disabled="isCreatingEnv">
              <option :value="null">Нет</option>
              <option v-for="env in environments" :key="env._id" :value="env._id">
                {{ env.name }}
              </option>
            </select>
            <button @click="isCreatingEnv = true" :disabled="isCreatingEnv">Создать</button>
            <button @click="handleDelete" :disabled="!activeEnvironmentId || isCreatingEnv" class="delete-btn">Удалить</button>
          </div>
          <div v-if="isCreatingEnv" class="form-group creation-group">
            <input type="text" v-model="newEnvName" placeholder="Название нового окружения" />
            <button @click="handleCreateEnv" class="save-btn">✓</button>
            <button @click="isCreatingEnv = false; newEnvName = ''" class="delete-btn">×</button>
          </div>
        </div>
        <table class="variables-table">
          <thead>
            <tr>
              <th class="checkbox-col"></th>
              <th>Переменная</th>
              <th>Initial Value</th>
              <th>Current Value</th>
              <th>Секрет</th>
              <th class="actions-col"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(variable, index) in envVariables" :key="index">
              <td class="checkbox-col"><input type="checkbox" v-model="variable.enabled" /></td>
              <td><input type="text" v-model="variable.key" placeholder="Variable Name" /></td>
              <td><input type="text" v-model="variable.value" /></td>
              <td><input type="text" v-model="variable.currentValue" /></td>
              <td class="checkbox-col"><input type="checkbox" v-model="variable.secret" /></td>
              <td class="actions-col">
                <button @click="removeEnvVariable(index)" class="delete-var-btn">&times;</button>
              </td>
            </tr>
          </tbody>
        </table>
        <button @click="addEnvVariable" class="add-var-btn">Добавить</button>
      </div>

      <!-- Globals Tab Content -->
      <div v-if="activeTab === 'globals'" class="tab-content">
        <div class="tab-toolbar">
            <div class="form-group">
              <label for="active-globals">Переменные globals:</label>
              <select id="active-globals" v-model="activeGlobalEnvironmentId" :disabled="isCreatingGlobal">
                <option :value="null">Нет</option>
                <option v-for="env in globalEnvironments" :key="env._id" :value="env._id">
                  {{ env.name }}
                </option>
              </select>
              <button @click="isCreatingGlobal = true" :disabled="isCreatingGlobal">Создать</button>
              <button @click="handleDelete" :disabled="!activeGlobalEnvironmentId || isCreatingGlobal" class="delete-btn">Удалить</button>
            </div>
            <div v-if="isCreatingGlobal" class="form-group creation-group">
              <input type="text" v-model="newGlobalName" placeholder="Название нового globals" />
              <button @click="handleCreateGlobal" class="save-btn">✓</button>
              <button @click="isCreatingGlobal = false; newGlobalName = ''" class="delete-btn">×</button>
            </div>
        </div>
        <table class="variables-table">
          <thead>
            <tr>
              <th class="checkbox-col"></th>
              <th>Переменная</th>
              <th>Initial Value</th>
              <th>Current Value</th>
              <th>Секрет</th>
              <th class="actions-col"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(variable, index) in globalVariables" :key="index">
              <td class="checkbox-col"><input type="checkbox" v-model="variable.enabled" /></td>
              <td><input type="text" v-model="variable.key" placeholder="Variable Name" /></td>
              <td><input type="text" v-model="variable.value" /></td>
              <td><input type="text" v-model="variable.currentValue" /></td>
              <td class="checkbox-col"><input type="checkbox" v-model="variable.secret" /></td>
              <td class="actions-col">
                <button @click="removeGlobalVariable(index)" class="delete-var-btn">&times;</button>
              </td>
            </tr>
          </tbody>
        </table>
        <button @click="addGlobalVariable" class="add-var-btn">Добавить</button>
      </div>
    </div>

    <template #footer>
       <button @click="handleSave" class="save-btn">Сохранить</button>
      <button @click="$emit('close')">Закрыть</button>
    </template>
  </Modal>
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue';
import Modal from '../common/Modal.vue';
import api from '../../services/api';
import { useUiStore } from '../../stores/uiStore';

const emits = defineEmits(['close']);
const uiStore = useUiStore();

const environments = ref([]);
const globalEnvironments = ref([]);
const fileInput = ref(null);
const error = ref('');
const activeTab = ref('env'); // 'env' or 'globals'

// --- State ---
const activeEnvironmentId = ref(uiStore.activeEnvironmentId);
const activeGlobalEnvironmentId = ref(uiStore.activeGlobalEnvironmentId);
const envVariables = ref([]);
const globalVariables = ref([]);
const isCreatingEnv = ref(false);
const newEnvName = ref('');
const isCreatingGlobal = ref(false);
const newGlobalName = ref('');

const isExportDisabled = computed(() => {
  if (activeTab.value === 'env') {
    return !activeEnvironmentId.value;
  }
  if (activeTab.value === 'globals') {
    return !activeGlobalEnvironmentId.value;
  }
  return true; // Should not happen
});

// --- Methods for ENV Tab ---
const addEnvVariable = () => {
  envVariables.value.push({ key: '', value: '', enabled: true, secret: false });
};
const removeEnvVariable = (index) => {
  envVariables.value.splice(index, 1);
};

// --- Methods for Globals Tab ---
const addGlobalVariable = () => {
  globalVariables.value.push({ key: '', value: '', enabled: true, secret: false });
};
const removeGlobalVariable = (index) => {
  globalVariables.value.splice(index, 1);
};

// --- Data Fetching ---
const fetchDecryptedVariables = async (id, targetVariableArray) => {
  if (!id) {
    targetVariableArray.value = [];
    return;
  }
  try {
    error.value = '';
    const environmentData = await api.exportEnvironment(id);
    targetVariableArray.value = environmentData.values.map(v => ({ ...v, currentValue: v.value, secret: v.secret || false }));
  } catch (err) {
    console.error(`Failed to fetch decrypted variables for ${id}:`, err);
    error.value = 'Не удалось загрузить переменные.';
    targetVariableArray.value = [];
  }
};

const fetchAllEnvironments = async () => {
  try {
    const [envsResponse, globalsResponse] = await Promise.all([
      api.getAllEnvironments('env'),
      api.getAllEnvironments('globals'),
    ]);
    environments.value = envsResponse.data.environments.sort((a, b) => b.name.localeCompare(a.name));
    globalEnvironments.value = globalsResponse.data.environments.sort((a, b) => b.name.localeCompare(a.name));
  } catch (err) {
    console.error('Failed to fetch environments:', err);
    error.value = 'Не удалось загрузить список окружений.';
  }
};

watch(activeEnvironmentId, (newId) => {
  uiStore.setActiveEnvironment(newId);
  fetchDecryptedVariables(newId, envVariables);
});

watch(activeGlobalEnvironmentId, (newId) => {
  uiStore.setActiveGlobalEnvironment(newId);
  fetchDecryptedVariables(newId, globalVariables);
});

const handleSave = async () => {
  error.value = '';
  let idToSave, valuesToSave, type;

  if (activeTab.value === 'env') {
    idToSave = activeEnvironmentId.value;
    valuesToSave = envVariables.value;
    type = 'Окружение';
  } else {
    idToSave = activeGlobalEnvironmentId.value;
    valuesToSave = globalVariables.value;
    type = 'Глобальные переменные';
  }

  if (!idToSave) {
    error.value = `Нет активного элемента для сохранения (${type}).`;
    return;
  }

  try {
    const finalValues = valuesToSave.map(({ key, value, enabled, secret }) => ({ key, value, enabled, secret }));
    await api.updateEnvironment(idToSave, finalValues);
    alert(`${type} успешно сохранено!`);
  } catch (err) {
    console.error(`Failed to save ${type}:`, err);
    error.value = `Ошибка сохранения: ${err.message}`;
  }
};

const handleCreateEnv = async () => {
  if (!newEnvName.value.trim()) return;
  try {
    const newEnv = await api.createEnvironment(newEnvName.value, 'env');
    await fetchAllEnvironments();
    activeEnvironmentId.value = newEnv.data.environment._id;
    uiStore.setActiveEnvironment(newEnv.data.environment._id);
    fetchDecryptedVariables(activeEnvironmentId.value, envVariables);
    newEnvName.value = '';
    isCreatingEnv.value = false;
  } catch (err) {
    error.value = `Ошибка создания: ${err.message}`;
  }
};

const handleCreateGlobal = async () => {
  if (!newGlobalName.value.trim()) return;
  try {
    const newGlobal = await api.createEnvironment(newGlobalName.value, 'globals');
    await fetchAllEnvironments();
    const newId = newGlobal.data.environment._id;
    activeGlobalEnvironmentId.value = newId;
    uiStore.setActiveGlobalEnvironment(newId);
    fetchDecryptedVariables(newId, globalVariables);
    newGlobalName.value = '';
    isCreatingGlobal.value = false;
  } catch (err) {
    error.value = `Ошибка создания: ${err.message}`;
  }
};

const handleDelete = async () => {
  const idToDelete = activeTab.value === 'env' ? activeEnvironmentId.value : activeGlobalEnvironmentId.value;
  const nameToDelete = activeTab.value === 'env' 
    ? environments.value.find(e => e._id === idToDelete)?.name
    : globalEnvironments.value.find(e => e._id === idToDelete)?.name;

  if (!idToDelete) return;

  if (confirm(`Вы уверены, что хотите удалить \"${nameToDelete}\"?`)) {
    try {
      await api.deleteEnvironment(idToDelete);
      await fetchAllEnvironments();
      if (activeTab.value === 'env') {
        activeEnvironmentId.value = null;
        uiStore.setActiveEnvironment(null);
        envVariables.value = [];
      } else {
        activeGlobalEnvironmentId.value = null;
        uiStore.setActiveGlobalEnvironment(null);
        globalVariables.value = [];
      }
    } catch (err) {
      error.value = `Ошибка удаления: ${err.message}`;
    }
  }
};

const triggerFileInput = () => {
  fileInput.value.click();
};

const handleFileImport = async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  error.value = '';
  try {
    await api.importEnvironment(file);
    alert('Файл успешно импортирован!');
    await fetchAllEnvironments(); // Refresh both lists
  } catch (err) {
    console.error('Failed to import file:', err);
    error.value = `Ошибка импорта: ${err.message}`;
  }
};

const handleExport = async () => {
  const idToExport = activeTab.value === 'env' ? activeEnvironmentId.value : activeGlobalEnvironmentId.value;
  if (!idToExport) return;

  error.value = '';
  try {
    const environmentData = await api.exportEnvironment(idToExport);
    
    // Apply secret masking for export
    const exportedData = { ...environmentData };
    exportedData.values = exportedData.values.map(v => {
      if (v.secret) {
        return { ...v, value: `{{vault:${v.key}}}` };
      } else {
        return v;
      }
    });

    const dataStr = JSON.stringify(exportedData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${environmentData.name || 'export'}.postman_environment.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error('Failed to export environment:', err);
    error.value = `Ошибка экспорта: ${err.message}`;
  }
};

onMounted(() => {
  fetchAllEnvironments();
  if (activeEnvironmentId.value && activeEnvironmentId.value !== 'null') {
    fetchDecryptedVariables(activeEnvironmentId.value, envVariables);
  }
  if (activeGlobalEnvironmentId.value && activeGlobalEnvironmentId.value !== 'null') {
    fetchDecryptedVariables(activeGlobalEnvironmentId.value, globalVariables);
  }
});

</script>

<style scoped>
.modal-content {
  padding: 20px;
  min-width: 700px;
}
.toolbar {
  display: flex;
  justify-content: flex-end; /* Align buttons to the right */
  align-items: center;
  margin-bottom: 20px;
}
.tab-toolbar {
  margin-bottom: 15px;
}
.form-group-column {
  display: flex;
  flex-direction: column;
  gap: 15px; /* Space between dropdowns */
}
.form-group {
  display: flex;
  align-items: center;
  gap: 10px;
}
.form-group label {
  white-space: nowrap;
}
.buttons {
  display: flex;
  gap: 10px;
}
select {
  padding: 8px;
  border-radius: 4px;
  border: 1px solid #ccc;
  min-width: 200px; /* Give dropdowns a consistent width */
}
button {
  padding: 8px 15px;
  border: 1px solid #ccc;
  border-radius: 4px;
  cursor: pointer;
  background-color: #f0f0f0;
}
button:hover {
  background-color: #e0e0e0;
}
button:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
.error-message {
  color: #dc3545;
  margin-bottom: 15px;
}

/* Tabs */
.tabs {
  display: flex;
  border-bottom: 1px solid #ccc;
  margin-bottom: 20px;
}
.tabs button {
  padding: 10px 20px;
  border: none;
  background-color: transparent;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}
.tabs button.active {
  border-bottom-color: #007bff;
  font-weight: bold;
}

.tab-content {
  /* Styles for the content area of the tabs */
}

.variables-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 10px;
}
.variables-table th,
.variables-table td {
  border: 1px solid #ddd;
  padding: 8px;
  text-align: left;
}
.variables-table th {
  background-color: #f9f9f9;
}
.variables-table input[type="text"] {
  width: 100%;
  border: 1px solid transparent;
  background: transparent;
  padding: 6px;
  box-sizing: border-box;
}
.variables-table input[type="text"]:focus {
  border-color: #007bff;
  outline: none;
  background-color: white;
}
.checkbox-col {
  width: 40px;
  text-align: center;
}
.actions-col {
  width: 40px;
  text-align: center;
}
.delete-var-btn {
  background: none;
  border: none;
  color: #dc3545;
  cursor: pointer;
  font-size: 1.2rem;
  padding: 0;
}
.add-var-btn {
  margin-top: 10px;
}
.save-btn {
    background-color: #28a745;
    color: white;
    border-color: #28a745;
}
.save-btn:hover {
    background-color: #218838;
}
.delete-btn {
    background-color: #dc3545;
    color: white;
    border-color: #dc3545;
}
.delete-btn:hover {
    background-color: #c82333;
}
.creation-group {
    margin-top: 10px;
}
.creation-group input {
    flex-grow: 1;
}
</style>
