const API_URL = "http://localhost:8000";

async function handleResponse(response) {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Erro na requisição (${response.status})`);
  }
  if (response.status === 204) return null;
  return response.json();
}

// Impressoras
export const getImpressoras = () =>
  fetch(`${API_URL}/impressoras`).then(handleResponse);

export const createImpressora = (data) =>
  fetch(`${API_URL}/impressoras`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }).then(handleResponse);

export const updateImpressora = (id, data) =>
  fetch(`${API_URL}/impressoras/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }).then(handleResponse);

export const deleteImpressora = (id) =>
  fetch(`${API_URL}/impressoras/${id}`, { method: "DELETE" }).then(handleResponse);

// Solicitações 
export const getSolicitacoes = () =>
  fetch(`${API_URL}/solicitacoes`).then(handleResponse);

export const createSolicitacao = (data) =>
  fetch(`${API_URL}/solicitacoes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }).then(handleResponse);

export const updateSolicitacao = (id, data) =>
  fetch(`${API_URL}/solicitacoes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }).then(handleResponse);

export const deleteSolicitacao = (id) =>
  fetch(`${API_URL}/solicitacoes/${id}`, { method: "DELETE" }).then(handleResponse);

// Upload e Download STL 
export const uploadStl = (solicitacaoId, file) => {
  const formData = new FormData();
  formData.append("file", file);
  return fetch(`${API_URL}/solicitacoes/${solicitacaoId}/arquivo`, {
    method: "POST",
    body: formData,
  }).then(handleResponse);
};

export const getDownloadStlUrl = (solicitacaoId) =>
  `${API_URL}/solicitacoes/${solicitacaoId}/arquivo`;