import { RecipientRepository, CreateRecipientInput } from '../repositories/recipient.repository.js';
import { CsvService, CsvImportResult, CsvRowPreview } from './csv.service.js';

export class RecipientService {
  private repository: RecipientRepository;
  private csvService: CsvService;

  constructor() {
    this.repository = new RecipientRepository();
    this.csvService = new CsvService();
  }

  public parseCsvPreview(csvBufferOrString: Buffer | string): CsvImportResult {
    return this.csvService.parseAndValidateCsv(csvBufferOrString);
  }

  public async confirmImport(rows: CsvRowPreview[]) {
    const validRows = rows.filter((r) => r.valid && r.normalizedPhone);

    const recipientInputs: CreateRecipientInput[] = validRows.map((r) => ({
      name: r.name,
      phone: r.normalizedPhone!,
      email: r.email,
      customData: {
        ...r.customData,
        email: r.email,
        phone: r.normalizedPhone!,
        name: r.name,
      },
      status: 'active',
    }));

    const imported = await this.repository.upsertMany(recipientInputs);
    return {
      importedCount: imported.length,
      recipients: imported,
    };
  }

  public async getRecipients(params: { page?: number; limit?: number; search?: string; status?: string }) {
    return this.repository.findMany(params);
  }

  public async getRecipientsByIds(ids: string[]) {
    return this.repository.findByIds(ids);
  }

  public async deleteRecipient(id: string) {
    return this.repository.delete(id);
  }

  public async deleteRecipients(ids: string[]) {
    return this.repository.deleteMany(ids);
  }
}
