import { describe, it, expect } from 'vitest';
import { renderTemplate, extractTemplateVariables } from '../utils/template.js';

describe('Template Engine', () => {
  it('should extract template variables', () => {
    const tpl = 'Hello {{name}}, welcome to {{course}} on {{date}}.';
    const vars = extractTemplateVariables(tpl);
    expect(vars).toEqual(['name', 'course', 'date']);
  });

  it('should correctly replace template variables', () => {
    const tpl = 'Hello {{name}},\nYour {{course}} status is updated.';
    const data = { name: 'Sanjeev', course: 'B.Sc CS' };
    const res = renderTemplate(tpl, data);

    expect(res.rendered).toBe('Hello Sanjeev,\nYour B.Sc CS status is updated.');
    expect(res.missingVariables).toEqual([]);
  });

  it('should detect missing template variables', () => {
    const tpl = 'Hello {{name}}, your {{course}} is on {{date}}.';
    const data = { name: 'Sanjeev' };
    const res = renderTemplate(tpl, data);

    expect(res.missingVariables).toEqual(['course', 'date']);
  });
});
