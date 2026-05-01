export function syntaxHighlight(json: string): string {
  const escaped = json
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return escaped.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
    (match) => {
      let cls = 'json-number';
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = 'json-key';
        } else {
          cls = 'json-string';
        }
      } else if (/true|false/.test(match)) {
        cls = 'json-bool';
      } else if (/null/.test(match)) {
        cls = 'json-null';
      }
      return `<span class="${cls}">${match}</span>`;
    }
  );
}

export function formatJSON(input: string): { result: string; error: string | null } {
  try {
    const parsed = JSON.parse(input);
    return { result: JSON.stringify(parsed, null, 2), error: null };
  } catch (e) {
    return { result: '', error: (e as Error).message };
  }
}

export function minifyJSON(input: string): { result: string; error: string | null } {
  try {
    const parsed = JSON.parse(input);
    return { result: JSON.stringify(parsed), error: null };
  } catch (e) {
    return { result: '', error: (e as Error).message };
  }
}

export function validateJSON(input: string): { valid: boolean; error: string | null; lineNumber?: number } {
  if (!input.trim()) return { valid: false, error: null };
  try {
    JSON.parse(input);
    return { valid: true, error: null };
  } catch (e) {
    const err = e as Error;
    const match = err.message.match(/position (\d+)/);
    let lineNumber: number | undefined;
    if (match) {
      const pos = parseInt(match[1]);
      lineNumber = input.substring(0, pos).split('\n').length;
    }
    return { valid: false, error: err.message, lineNumber };
  }
}

export function getJSONStats(input: string): { keys: number; depth: number; size: string } | null {
  try {
    const parsed = JSON.parse(input);
    let keys = 0;
    let maxDepth = 0;

    function traverse(obj: unknown, depth: number) {
      maxDepth = Math.max(maxDepth, depth);
      if (typeof obj === 'object' && obj !== null) {
        if (Array.isArray(obj)) {
          obj.forEach(item => traverse(item, depth + 1));
        } else {
          Object.entries(obj as Record<string, unknown>).forEach(([, val]) => {
            keys++;
            traverse(val, depth + 1);
          });
        }
      }
    }

    traverse(parsed, 0);
    const bytes = new Blob([input]).size;
    const size = bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
    return { keys, depth: maxDepth, size };
  } catch {
    return null;
  }
}
