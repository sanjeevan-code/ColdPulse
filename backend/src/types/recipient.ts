export interface RecipientDTO {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  customData?: Record<string, any> | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}
