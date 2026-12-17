import React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { promptsApi } from "./api.js";

const categories = ["Writing", "Coding", "Research", "Productivity", "Marketing", "Other"];
const blankPrompt = { title: "", description: "", content: "", category: "Writing", tags: "" };

function toForm(prompt) {
  return {
    title: prompt.title,
    description: prompt.description || "",
    content: prompt.content,
    category: prompt.category,
    tags: (prompt.tags || []).join(", ")
  };
}

function extractVariables(content) {
  return [...new Set([...content.matchAll(/\{\{\s*([\w.-]+)\s*\}\}/g)].map((match) => match[1]))];
}

function App() {
  const [prompts, setPrompts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(blankPrompt);
  const [variables, setVariables] = useState({});
  const [improvementGoal, setImprovementGoal] = useState("");
  const [service, setService] = useState({ database: "checking", aiConfigured: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadPrompts = useCallback(async (signal) => {
    setLoading(true);
    try {
      const result = await promptsApi.list({ category, q: search.trim(), favorites: favoritesOnly, signal });
      setPrompts(result.data);
      setError("");
    } catch (loadError) {
      if (loadError.name !== "AbortError") setError(loadError.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [category, favoritesOnly, search]);

  useEffect(() => {
    const controller = new AbortController();
    loadPrompts(controller.signal);
    return () => controller.abort();
  }, [loadPrompts]);

  useEffect(() => {
    promptsApi.health()
      .then(setService)
      .catch(() => setService({ database: "unavailable", aiConfigured: false }));
  }, []);

  const selectedPrompt = prompts.find((prompt) => prompt._id === selectedId);
  const variablesInPrompt = useMemo(() => extractVariables(form.content), [form.content]);
  const preview = useMemo(
    () => form.content.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (placeholder, key) =>
      variables[key]?.trim() ? variables[key] : placeholder
    ),
    [form.content, variables]
  );

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setNotice("");
  }

  function startNewPrompt() {
    setSelectedId(null);
    setForm(blankPrompt);
    setVariables({});
    setImprovementGoal("");
    setError("");
    setNotice("");
  }

  function selectPrompt(prompt) {
    setSelectedId(prompt._id);
    setForm(toForm(prompt));
    setVariables({});
    setImprovementGoal("");
    setError("");
    setNotice("");
  }

  async function savePrompt(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean)
    };

    try {
      const result = selectedId
        ? await promptsApi.update(selectedId, payload)
        : await promptsApi.create(payload);
      setSelectedId(result.data._id);
      setForm(toForm(result.data));
      setNotice("Prompt saved to your pantry.");
      await loadPrompts();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleFavorite(prompt) {
    try {
      await promptsApi.update(prompt._id, { favorite: !prompt.favorite });
      await loadPrompts();
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  async function deletePrompt(prompt) {
    if (!window.confirm(`Delete “${prompt.title}”? This cannot be undone.`)) return;
    try {
      await promptsApi.remove(prompt._id);
      if (selectedId === prompt._id) startNewPrompt();
      await loadPrompts();
      setNotice("Prompt deleted.");
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  async function improvePrompt() {
    setOptimizing(true);
    setError("");
    setNotice("");
    try {
      const result = await promptsApi.optimize(form.content, improvementGoal);
      setForm((current) => ({ ...current, content: result.data.content }));
      setNotice("Gemini suggested a rewrite. Review it, then save your prompt if you want to keep it.");
    } catch (optimizeError) {
      setError(optimizeError.message);
    } finally {
      setOptimizing(false);
    }
  }

  async function copyPreview() {
    try {
      await navigator.clipboard.writeText(preview);
      setNotice("Filled prompt copied to clipboard.");
    } catch {
      setError("Clipboard access was blocked. Select and copy the preview manually.");
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Prompt Pantry home">
          <span className="brand-mark" aria-hidden="true">p</span>
          <span>prompt pantry</span>
        </a>
        <div className="topbar-status">
          <span className={`connection-dot ${service.database === "connected" ? "connected" : ""}`} />
          {service.database === "connected" ? "Pantry synced" : "Connecting to pantry"}
          <span className="topbar-divider" />
          <span className={`ai-pill ${service.aiConfigured ? "ai-ready" : ""}`}>
            <span aria-hidden="true">✳</span> {service.aiConfigured ? "Gemini ready" : "Manual mode"}
          </span>
        </div>
      </header>

      <section className="intro">
        <div className="eyebrow"><span className="eyebrow-line" /> A BETTER HOME FOR YOUR BEST IDEAS</div>
        <h1>Keep your prompts<br /><em>close at hand.</em></h1>
        <p>This is a prompt library, not a chatbot. Save reusable instructions, fill in details, and copy them to use elsewhere.</p>
      </section>

      <section className="workspace" aria-label="Prompt Pantry workspace">
        <aside className="library">
          <div className="library-heading">
            <div>
              <div className="section-kicker">YOUR COLLECTION</div>
              <h2>The pantry <span>{prompts.length}</span></h2>
            </div>
            <button className="new-button" onClick={startNewPrompt} aria-label="Create a new prompt">＋</button>
          </div>

          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search your prompts"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search prompts"
            />
          </label>

          <button
            className={`category-link ${category === "all" && !favoritesOnly ? "active" : ""}`}
            onClick={() => { setCategory("all"); setFavoritesOnly(false); }}
          >
            <span>All prompts</span><span className="category-arrow">↗</span>
          </button>
          <button
            className={`category-link ${favoritesOnly ? "active" : ""}`}
            onClick={() => setFavoritesOnly((current) => !current)}
          >
            <span><span className="favorite-star">★</span> Favorites</span>
            <span className="category-arrow">↗</span>
          </button>
          <div className="category-label">SHELVES</div>
          <nav className="category-list" aria-label="Filter by category">
            {categories.map((item) => (
              <button
                className={`category-link ${category === item ? "active" : ""}`}
                key={item}
                onClick={() => { setCategory(item); setFavoritesOnly(false); }}
              >
                <span>{item}</span>
                <span className="category-arrow">↗</span>
              </button>
            ))}
          </nav>

          <div className="library-footer">
            <span className="library-footer-mark">✳</span>
            <p>A good prompt is a recipe.<br />Keep the useful ones.</p>
          </div>
        </aside>

        <section className="prompt-list" aria-label="Saved prompts">
          <div className="list-heading">
            <div>
              <div className="section-kicker">{favoritesOnly ? "YOUR FAVORITES" : category === "all" ? "READY WHEN YOU ARE" : `THE ${category.toUpperCase()} SHELF`}</div>
              <h2>{favoritesOnly ? "Worth keeping." : category === "all" ? "Your prompt library." : `${category} prompts.`}</h2>
            </div>
            <span className="list-count">{prompts.length} {prompts.length === 1 ? "prompt" : "prompts"}</span>
          </div>
          {error && <div className="error-banner" role="alert">{error}</div>}
          <div className="prompt-cards" aria-live="polite">
            {loading ? (
              <div className="empty-state"><span className="spinner" /> Opening the pantry…</div>
            ) : prompts.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon" aria-hidden="true">✳</span>
                <strong>{search || category !== "all" || favoritesOnly ? "Nothing on this shelf." : "A fresh pantry."}</strong>
                <span>{search || category !== "all" || favoritesOnly ? "Try another search or category." : "Save a prompt you want to use again."}</span>
                <button className="empty-action" onClick={startNewPrompt}>Create your first prompt <span>↗</span></button>
              </div>
            ) : prompts.map((prompt) => (
              <article className={`prompt-card ${selectedId === prompt._id ? "card-selected" : ""}`} key={prompt._id}>
                <div className="prompt-card-top">
                  <span className={`category-chip chip-${prompt.category.toLowerCase()}`}>{prompt.category}</span>
                  <div className="card-actions">
                    <button className={`card-icon ${prompt.favorite ? "is-favorite" : ""}`} onClick={() => toggleFavorite(prompt)} aria-label={prompt.favorite ? `Remove ${prompt.title} from favorites` : `Add ${prompt.title} to favorites`}>★</button>
                    <button className="card-icon delete-icon" onClick={() => deletePrompt(prompt)} aria-label={`Delete ${prompt.title}`}>×</button>
                  </div>
                </div>
                <button className="prompt-card-open" onClick={() => selectPrompt(prompt)}>
                  <strong>{prompt.title}</strong>
                  <span>{prompt.description || prompt.content.slice(0, 100)}</span>
                </button>
                <div className="prompt-card-bottom">
                  <div className="tag-row">{prompt.tags.slice(0, 3).map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
                  <span>{extractVariables(prompt.content).length} variables</span>
                </div>
              </article>
            ))}
          </div>
          <div className="list-footer">{prompts.length > 0 && "Select a prompt to fill its variables and preview it."}</div>
        </section>

        <section className="editor-panel" aria-label="Prompt editor">
          <div className="editor-heading">
            <div>
              <div className="section-kicker">{selectedId ? "PROMPT DETAILS" : "START WITH A GOOD IDEA"}</div>
              <h2>{selectedId ? "Tune this recipe." : "Save a new prompt."}</h2>
            </div>
            {selectedPrompt && <span className="saved-badge"><span /> SAVED</span>}
          </div>

          {error && <div className="error-banner editor-error" role="alert">{error}</div>}
          {notice && <div className="notice-banner" role="status">{notice}</div>}

          <form className="editor-form" onSubmit={savePrompt}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="prompt-title">Prompt name</label>
                <input id="prompt-title" name="title" value={form.title} onChange={updateField} maxLength={80} placeholder="e.g. Clear technical explainer" required />
              </div>
              <div className="field">
                <label htmlFor="prompt-category">Shelf</label>
                <select id="prompt-category" name="category" value={form.category} onChange={updateField}>
                  {categories.map((item) => <option key={item}>{item}</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="prompt-description">Short note <span>optional</span></label>
              <input id="prompt-description" name="description" value={form.description} onChange={updateField} maxLength={240} placeholder="What do you use this prompt for?" />
            </div>
            <div className="field">
              <label htmlFor="prompt-content">Prompt instructions <span>Use {"{{variable}}"} for reusable parts</span></label>
              <textarea id="prompt-content" name="content" value={form.content} onChange={updateField} maxLength={12000} placeholder={"You are an expert {{role}}. Help me with {{task}}.\n\nContext: {{context}}\n\nGive me a clear, practical answer."} rows={7} required />
            </div>
            <div className="field">
              <label htmlFor="prompt-tags">Tags <span>comma separated, up to 8</span></label>
              <input id="prompt-tags" name="tags" value={form.tags} onChange={updateField} placeholder="clear, reusable, beginner-friendly" />
            </div>
            <div className="ai-tools">
              <div>
                <label className="field-label" htmlFor="improvement-goal">Optional Gemini rewrite <span>{service.aiConfigured ? "available" : "not set up"}</span></label>
                <input
                  id="improvement-goal"
                  value={improvementGoal}
                  onChange={(event) => setImprovementGoal(event.target.value)}
                  maxLength={300}
                  placeholder="What should the rewrite improve?"
                />
              </div>
              <button className="polish-button" type="button" onClick={improvePrompt} disabled={!service.aiConfigured || optimizing || !form.content.trim()}>
                <span aria-hidden="true">✳</span> {optimizing ? "Rewriting…" : "Rewrite with Gemini"}
              </button>
            </div>
            {!service.aiConfigured && <p className="ai-hint">Gemini is optional. Add its API key to enable prompt rewrites; the prompt library works without it.</p>}

            <div className="editor-actions">
              <button className="save-button" type="submit" disabled={saving}>
                {saving ? "Saving…" : selectedId ? "Save changes" : "Save to pantry"} <span aria-hidden="true">↗</span>
              </button>
              {selectedId && <button className="text-button" type="button" onClick={startNewPrompt}>New prompt</button>}
            </div>
          </form>

          {variablesInPrompt.length > 0 && (
            <section className="preview-section" aria-label="Fill prompt variables">
              <div className="preview-heading">
                <div>
                  <div className="section-kicker">MAKE IT YOURS</div>
                  <h3>Fill the blanks.</h3>
                </div>
                <button className="copy-button" onClick={copyPreview}>Copy filled prompt <span>⧉</span></button>
              </div>
              <div className="variable-fields">
                {variablesInPrompt.map((variable) => (
                  <label className="field" key={variable}>
                    <span>{variable}</span>
                    <input
                      value={variables[variable] || ""}
                      onChange={(event) => setVariables((current) => ({ ...current, [variable]: event.target.value }))}
                      placeholder={`Add ${variable}`}
                    />
                  </label>
                ))}
              </div>
              <pre className="preview-output">{preview}</pre>
            </section>
          )}
        </section>
      </section>

      <footer className="footer">
        <span>Keep the instructions that make good work repeatable.</span>
        <span>PROMPT PANTRY <span className="footer-dot">·</span> 01</span>
      </footer>
    </main>
  );
}

export default App;
