const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers
      }
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Can’t reach the API. Check that the server is running, then try again.");
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error?.message || `Request failed (${response.status}).`);
  }
  return response.status === 204 ? null : response.json();
}

export const tasksApi = {
  list({ status = "all", q = "", signal } = {}) {
    const params = new URLSearchParams({ status, q });
    return request(`/tasks?${params}`, { signal });
  },
  create(task) {
    return request("/tasks", { method: "POST", body: JSON.stringify(task) });
  },
  update(id, task) {
    return request(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(task) });
  },
  remove(id) {
    return request(`/tasks/${id}`, { method: "DELETE" });
  }
};
