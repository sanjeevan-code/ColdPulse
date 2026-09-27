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
    recipients: Array<{ id: string; name: string; phone: string; email?: string; customData?: Record<string, any> }>
  ): PreviewMessageResult[] {
    return recipients.map((rec) => {
      // Merge base fields into template variables data dictionary
      const dataDict: Record<string, any> = {
        name: rec.name,
        phone: rec.phone,
        email: rec.email || '',
        ...(rec.customData || {}),
      };

      const result = renderTemplate(template, dataDict);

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
