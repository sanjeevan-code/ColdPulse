import { prisma } from './prisma.js';

export interface CreateRecipientInput {
  name: string;
  phone: string;
  email?: string;
  customData?: Record<string, any>;
  status?: string;
}

const memoryRecipients = new Map<string, any>();

export class RecipientRepository {
  public async upsertMany(recipients: CreateRecipientInput[]) {
    const results = [];
    for (const item of recipients) {
      const customDataStr = item.customData ? JSON.stringify(item.customData) : null;
      try {
        const recipient = await prisma.recipient.upsert({
          where: { phone: item.phone },
          update: {
            name: item.name,
            email: item.email || undefined,
            customData: customDataStr,
            status: item.status || 'active',
          },
          create: {
            name: item.name,
            phone: item.phone,
            email: item.email || null,
            customData: customDataStr,
            status: item.status || 'active',
          },
        });
        results.push(recipient);
      } catch (dbErr) {
        let existingKey: string | undefined;
        for (const [id, rec] of memoryRecipients.entries()) {
          if (rec.phone === item.phone) {
            existingKey = id;
            break;
          }
        }

        const id = existingKey || `rec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record = {
          id,
          name: item.name,
          phone: item.phone,
          email: item.email || null,
          customData: customDataStr,
          status: item.status || 'active',
          createdAt: existingKey ? memoryRecipients.get(existingKey).createdAt : new Date(),
          updatedAt: new Date(),
        };

        memoryRecipients.set(id, record);
        results.push(record);
      }
    }
    return results;
  }

  public async findMany(params: { page?: number; limit?: number; search?: string; status?: string }) {
    const page = params.page && params.page > 0 ? params.page : 1;
    const limit = params.limit && params.limit > 0 ? Math.min(params.limit, 100) : 20;
    const skip = (page - 1) * limit;

    try {
      const where: any = {};
      if (params.status) where.status = params.status;
      if (params.search) {
        where.OR = [
          { name: { contains: params.search } },
          { phone: { contains: params.search } },
          { email: { contains: params.search } },
        ];
      }

      const [items, total] = await Promise.all([
        prisma.recipient.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
        }),
        prisma.recipient.count({ where }),
      ]);

      return {
        items: items.map((r: any) => ({
          ...r,
          customData: r.customData ? JSON.parse(r.customData) : null,
        })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (dbErr) {
      let all = Array.from(memoryRecipients.values());
      if (params.status) {
        all = all.filter((r: any) => r.status === params.status);
      }
      if (params.search) {
        const query = params.search.toLowerCase();
        all = all.filter(
          (r: any) =>
            r.name.toLowerCase().includes(query) ||
            r.phone.toLowerCase().includes(query) ||
            (r.email && r.email.toLowerCase().includes(query))
        );
      }

      const total = all.length;
      const paginated = all.slice(skip, skip + limit);

      return {
        items: paginated.map((r: any) => ({
          ...r,
          customData: r.customData ? JSON.parse(r.customData) : null,
        })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }
  }

  public async findByIds(ids: string[]) {
    try {
      const records = await prisma.recipient.findMany({
        where: {
          id: { in: ids },
        },
      });
      return records.map((r: any) => ({
        ...r,
        customData: r.customData ? JSON.parse(r.customData) : null,
      }));
    } catch (dbErr) {
      const matched = ids.map((id) => memoryRecipients.get(id)).filter(Boolean);
      return matched.map((r: any) => ({
        ...r,
        customData: r.customData ? JSON.parse(r.customData) : null,
      }));
    }
  }

  public async countAll() {
    try {
      return await prisma.recipient.count();
    } catch (dbErr) {
      return memoryRecipients.size;
    }
  }

  public async delete(id: string) {
    try {
      await prisma.recipient.delete({ where: { id } });
    } catch (dbErr) {
      memoryRecipients.delete(id);
    }
    return { success: true };
  }

  public async deleteMany(ids: string[]) {
    try {
      await prisma.recipient.deleteMany({ where: { id: { in: ids } } });
    } catch (dbErr) {
      for (const id of ids) {
        memoryRecipients.delete(id);
      }
    }
    return { success: true, count: ids.length };
  }
}
