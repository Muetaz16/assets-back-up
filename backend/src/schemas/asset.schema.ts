import { z } from 'zod';

export const assetCreateSchema = z.object({
    assetCode: z.preprocess((val) => val === '' ? undefined : val, z.string().optional()),
    categoryName: z.string().min(1),
    brand: z.string().min(1),
    model: z.string().min(1),
    serialNumber: z.preprocess((val) => val === '' ? null : val, z.string().nullable().optional()),
    specs: z.preprocess((val) => val === '' ? null : val, z.string().nullable().optional()),
    macAddress: z.preprocess((val) => val === '' ? null : val, z.string().nullable().optional()),
    purchaseDate: z.string().pipe(z.coerce.date()),
    warrantyExpiry: z.preprocess((val) => val === '' ? null : val, z.union([z.string().pipe(z.coerce.date()), z.date()]).nullable().optional()),
    status: z.enum(['IN_STOCK', 'ASSIGNED', 'MAINTENANCE', 'RETIRED', 'SCRAPPED']).optional(),
    companyId: z.preprocess((val) => val === '' ? null : val, z.string().nullable().optional()),
});

export const assetUpdateSchema = assetCreateSchema.partial();
