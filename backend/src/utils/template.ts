/**
 * Template engine for message personalization.
 * Safe regex replacement without eval() or dynamic function execution.
 */

export interface RenderTemplateResult {
  rendered: string;
  missingVariables: string[];
  usedVariables: string[];
}

/**
 * Extracts all unique variable names from template string (e.g. {{name}} -> "name")
 */
export function extractTemplateVariables(template: string): string[] {
  if (!template) return [];
  const regex = /\{\{\s*([a-zA-Z0-9_\-]+)\s*\}\}/g;
  const matches = new Set<string>();
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    if (match[1]) {
      matches.add(match[1].trim());
    }
  }

  return Array.from(matches);
}

/**
 * Renders a template using provided key-value dictionary.
 * Supports global fallback values for missing CSV variables.
 * Reports missing variables cleanly.
 */
export function renderTemplate(
  template: string,
  data: Record<string, any>,
  fallbackValues?: Record<string, string>
): RenderTemplateResult {
  if (!template) {
    return { rendered: '', missingVariables: [], usedVariables: [] };
  }

  const requiredVars = extractTemplateVariables(template);
  const missingVariables: string[] = [];
  const usedVariables: string[] = [];

  let rendered = template;

  for (const varName of requiredVars) {
    let value = data[varName] !== undefined && data[varName] !== null ? String(data[varName]) : undefined;

    // Check global fallback value if CSV recipient data does not provide a value
    if ((value === undefined || value.trim() === '') && fallbackValues && fallbackValues[varName] !== undefined && fallbackValues[varName].trim() !== '') {
      value = fallbackValues[varName].trim();
    }

    if (value === undefined || value.trim() === '') {
      missingVariables.push(varName);
      const varRegex = new RegExp(`\\{\\{\\s*${escapeRegExp(varName)}\\s*\\}\\}`, 'g');
      rendered = rendered.replace(varRegex, '');
    } else {
      usedVariables.push(varName);
      const varRegex = new RegExp(`\\{\\{\\s*${escapeRegExp(varName)}\\s*\\}\\}`, 'g');
      rendered = rendered.replace(varRegex, value);
    }
  }

  return {
    rendered,
    missingVariables,
    usedVariables,
  };
}

/**
 * Sanitizes value to prevent CSV Formula Injection.
 * Preserves international phone numbers starting with '+' (e.g. +919876543210).
 */
export function sanitizeCsvField(val: string): string {
  if (!val) return '';
  const trimmed = val.trim();

  // If it's a valid international phone number starting with '+', do not prepend single quote
  if (/^\+\d{7,15}$/.test(trimmed)) {
    return trimmed;
  }

  // Sanitize formula triggers: '=', '+', '-', '@', '\t', '\r'
  if (['=', '+', '-', '@', '\t', '\r'].some((char) => trimmed.startsWith(char))) {
    return `'${trimmed}`;
  }
  return trimmed;
}

function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
