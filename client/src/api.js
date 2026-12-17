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

export const promptsApi = {
  health() {
    return request("/health");
  },
  list({ category = "all", q = "", favorites = false, signal } = {}) {
    const params = new URLSearchParams({ category, q, favorites: String(favorites) });
    return request(`/prompts?${params}`, { signal });
  },
  create(prompt) {
    return request("/prompts", { method: "POST", body: JSON.stringify(prompt) });
  },
  update(id, changes) {
    return request(`/prompts/${id}`, { method: "PATCH", body: JSON.stringify(changes) });
  },
  remove(id) {
    return request(`/prompts/${id}`, { method: "DELETE" });
  },
  optimize(content, goal) {
    return request("/prompts/optimize", {
      method: "POST",
      body: JSON.stringify({ content, goal })
    });
  }
};
