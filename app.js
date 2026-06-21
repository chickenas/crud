const entityName = "Item";
const entityNamePlural = "Items";
const RESOURCE_PATH = "/api/items";
const API_URL = new URL(RESOURCE_PATH, window.location.origin === "null" ? "http://localhost:3000" : window.location.origin).toString();

const fields = [
  {
    name: "name",
    label: "Name",
    type: "text",
    placeholder: "Enter a name",
    required: true,
  },
  {
    name: "description",
    label: "Description",
    type: "textarea",
    placeholder: "Add a short description",
    required: true,
  },
  {
    name: "status",
    label: "Status",
    type: "text",
    placeholder: "Draft, active, archived...",
    required: false,
  },
];

const form = document.querySelector("#crudForm");
const formTitle = document.querySelector("#formTitle");
const listTitle = document.querySelector("#listTitle");
const tableHead = document.querySelector("#tableHead");
const tableBody = document.querySelector("#tableBody");
const emptyState = document.querySelector("#emptyState");
const searchInput = document.querySelector("#searchInput");
const resetButton = document.querySelector("#resetButton");
const entityLabel = document.querySelector("#entityLabel");

let records = [];
let editingId = null;
let isLoading = true;
let loadError = "";

entityLabel.textContent = entityNamePlural;
formTitle.textContent = `Add ${entityName.toLowerCase()}`;
listTitle.textContent = `${entityName} list`;

renderForm();
renderTable();

form.addEventListener("submit", handleSubmit);
searchInput.addEventListener("input", renderTable);
resetButton.addEventListener("click", resetForm);

refreshRecords();

function renderForm() {
  form.innerHTML = fields
    .map((field) => {
      const fieldValue = editingId ? getEditingRecord()?.[field.name] ?? "" : "";
      const control = field.type === "textarea"
        ? `<textarea id="${field.name}" name="${field.name}" placeholder="${field.placeholder}" ${field.required ? "required" : ""}>${escapeHtml(fieldValue)}</textarea>`
        : `<input id="${field.name}" name="${field.name}" type="${field.type}" placeholder="${field.placeholder}" value="${escapeAttribute(fieldValue)}" ${field.required ? "required" : ""} />`;

      return `
        <div class="field">
          <label for="${field.name}">${field.label}</label>
          ${control}
        </div>
      `;
    })
    .join("");

  const buttonRow = document.createElement("div");
  buttonRow.className = "button-row";
  buttonRow.innerHTML = `
    <button class="primary-button" type="submit">${editingId ? "Update" : "Create"} ${entityName}</button>
    <button class="secondary-button" type="button" id="clearFormButton">Clear</button>
  `;

  form.appendChild(buttonRow);
  form.querySelector("#clearFormButton").addEventListener("click", resetForm);
}

function renderTable() {
  if (isLoading) {
    tableHead.innerHTML = "";
    tableBody.innerHTML = "";
    emptyState.style.display = "block";
    emptyState.textContent = "Loading records from the API...";
    return;
  }

  const query = searchInput.value.trim().toLowerCase();
  const visibleRecords = records.filter((record) => {
    if (!query) {
      return true;
    }

    return fields.some((field) => String(record[field.name] ?? "").toLowerCase().includes(query));
  });

  tableHead.innerHTML = `
    <tr>
      <th>#</th>
      ${fields.map((field) => `<th>${field.label}</th>`).join("")}
      <th>Updated</th>
      <th>Actions</th>
    </tr>
  `;

  if (loadError && !records.length) {
    tableBody.innerHTML = "";
    emptyState.style.display = "block";
    emptyState.textContent = loadError;
    return;
  }

  if (!visibleRecords.length) {
    tableBody.innerHTML = "";
    emptyState.style.display = "block";
    emptyState.textContent = query
      ? `No ${entityNamePlural.toLowerCase()} matched your search.`
      : `No ${entityNamePlural.toLowerCase()} yet. Use the form to add the first one.`;
    return;
  }

  emptyState.style.display = "none";

  tableBody.innerHTML = visibleRecords
    .map((record, index) => {
      return `
        <tr>
          <td>${index + 1}</td>
          ${fields
            .map((field) => `<td>${formatCellValue(record[field.name])}</td>`)
            .join("")}
          <td>${formatDate(record.updatedAt)}</td>
          <td>
            <div class="actions">
              <button class="icon-button" type="button" data-action="edit" data-id="${record.id}">Edit</button>
              <button class="icon-button danger" type="button" data-action="delete" data-id="${record.id}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  tableBody.querySelectorAll("button[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.getAttribute("data-action");
      const id = button.getAttribute("data-id");

      if (action === "edit") {
        startEditing(id);
      }

      if (action === "delete") {
        deleteRecord(id);
      }
    });
  });
}

function handleSubmit(event) {
  event.preventDefault();

  submitRecord();
}

function startEditing(id) {
  editingId = id;
  renderForm();
  formTitle.textContent = `Edit ${entityName.toLowerCase()}`;
  const editingRecord = getEditingRecord();

  if (!editingRecord) {
    return;
  }

  fields.forEach((field) => {
    const control = form.elements.namedItem(field.name);
    if (control) {
      control.value = editingRecord[field.name] ?? "";
    }
  });

  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function deleteRecord(id) {
  removeRecord(id);
}

function resetForm() {
  editingId = null;
  form.reset();
  formTitle.textContent = `Add ${entityName.toLowerCase()}`;
  renderForm();
}

async function refreshRecords() {
  isLoading = true;
  loadError = "";
  renderTable();

  try {
    const response = await apiRequest("");
    records = Array.isArray(response) ? response.map(normalizeRecord) : [];
  } catch (error) {
    loadError = `Unable to load records from the API at ${RESOURCE_PATH}. Start the Express server and check MongoDB.`;
    records = [];
    console.error(error);
  } finally {
    isLoading = false;
    renderTable();
  }
}

async function submitRecord() {
  const formData = new FormData(form);
  const recordData = fields.reduce((accumulator, field) => {
    accumulator[field.name] = String(formData.get(field.name) ?? "").trim();
    return accumulator;
  }, {});

  const now = new Date().toISOString();

  try {
    if (editingId) {
      const existingRecord = getEditingRecord();
      if (!existingRecord) {
        return;
      }

      const payload = {
        ...existingRecord,
        ...recordData,
        updatedAt: now,
      };
      const savedRecord = normalizeRecord(
        (await apiRequest(`/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        })) ?? payload,
      );

      records = records.map((record) => (record.id === editingId ? savedRecord : record));
    } else {
      const payload = {
        ...recordData,
        createdAt: now,
        updatedAt: now,
      };
      const savedRecord = normalizeRecord(
        (await apiRequest("", {
          method: "POST",
          body: JSON.stringify(payload),
        })) ?? { id: createId(), ...payload },
      );

      records = [savedRecord, ...records];
    }

    loadError = "";
    resetForm();
    renderTable();
  } catch (error) {
    loadError = `Unable to save this ${entityName.toLowerCase()}. Check the Express API and MongoDB connection.`;
    console.error(error);
    renderTable();
  }
}

async function removeRecord(id) {
  try {
    await apiRequest(`/${id}`, {
      method: "DELETE",
    });

    records = records.filter((record) => record.id !== id);

    if (editingId === id) {
      resetForm();
    }

    loadError = "";
    renderTable();
  } catch (error) {
    loadError = `Unable to delete this ${entityName.toLowerCase()}. Check the Express API and MongoDB connection.`;
    console.error(error);
    renderTable();
  }
}

function getEditingRecord() {
  return records.find((record) => record.id === editingId);
}

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function apiRequest(path = "", options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return null;
  }

  return response.json();
}

async function readErrorMessage(response) {
  const text = await response.text();

  if (!text) {
    return `Request failed with status ${response.status}`;
  }

  try {
    const parsed = JSON.parse(text);
    return parsed.message ?? parsed.error ?? `Request failed with status ${response.status}`;
  } catch {
    return text;
  }
}

function normalizeRecord(record) {
  return {
    id: String(record.id ?? createId()),
    createdAt: record.createdAt ?? record.created_at ?? "",
    updatedAt: record.updatedAt ?? record.updated_at ?? "",
    ...record,
  };
}

function formatDate(value) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatCellValue(value) {
  const text = String(value ?? "").trim();
  return text ? escapeHtml(text) : '<span class="muted">—</span>';
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll("\n", " &#10;");
}
