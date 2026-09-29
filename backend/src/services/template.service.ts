import { renderTemplate, extractTemplateVariables } from '../utils/template.js';

export interface PreviewMessageResult {
  recipientId: string;
  phone: string;
  name: string;
  message: string;
  missingVariables: string[];
}

export class TemplateService {
  public getTemplateVariables(template: string): string[] {
    return extractTemplateVariables(template);
  }

  public previewForRecipients(
    template: string,
    recipients: Array<{ id: string; name: string; phone: string; email?: string; customData?: Record<string, any> }>,
    fallbackValues?: Record<string, string>,
    recipientOverrides?: Record<string, Record<string, string>>
  ): PreviewMessageResult[] {
    return recipients.map((rec) => {
      const overrides = recipientOverrides?.[rec.id] || {};
      const customDataObj = typeof rec.customData === 'string' ? JSON.parse(rec.customData) : (rec.customData || {});

      // Merge base fields into template variables data dictionary, plus recipient overrides
      const dataDict: Record<string, any> = {
        name: rec.name,
        phone: rec.phone,
        email: rec.email || '',
        ...customDataObj,
        ...overrides,
      };

      const result = renderTemplate(template, dataDict, fallbackValues);

      return {
        recipientId: rec.id,
        phone: rec.phone,
        name: rec.name,
        message: result.rendered,
        missingVariables: result.missingVariables,
      };
    });
  }
}
