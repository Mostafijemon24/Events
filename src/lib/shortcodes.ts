export function formShortcode(id: string) {
  return `[event_form id="${id}"]`;
}

export function pageShortcode(id: string) {
  return `[event_page id="${id}"]`;
}

export function formDirectPath(id: string) {
  return `/f/${id}`;
}

export function pageDirectPath(slug: string) {
  return `/e/${slug}`;
}

export function formEmbedSnippet(id: string) {
  return `<div data-eai-form="${id}"></div>\n<script src="/embed/events-ai.js" async></script>`;
}

export function pageEmbedSnippet(id: string) {
  return `<div data-eai-page="${id}"></div>\n<script src="/embed/events-ai.js" async></script>`;
}

export function parseShortcodeId(code: string, tag: "event_form" | "event_page") {
  const m = code.match(new RegExp(`\\[${tag}\\s+id="([^"]+)"\\]`));
  return m?.[1] ?? null;
}
