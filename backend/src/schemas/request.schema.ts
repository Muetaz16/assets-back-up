import { z } from 'zod';

export const requestItemSchema = z.object({
    itemDescription: z.string().min(1),
    unit: z.string().min(1),
    requestedQty: z.coerce.number().int().positive(),
    receivedQty: z.coerce.number().int().optional().nullable(),
    isAsset: z.boolean().optional().default(true),
    isInStock: z.boolean().optional().nullable(),
    remarks: z.string().optional().nullable(),
});

export const requestSchema = z.object({
    recipientName: z.string().min(1),
    unit: z.string().optional().or(z.literal('')),
    department: z.string().optional().or(z.literal('')),
    site: z.string().min(1),
    receiveDate: z.string().pipe(z.coerce.date()).optional(),
    items: z.array(requestItemSchema).min(1).max(5, "Maximum 5 items allowed per request"),
    status: z.string().optional(),
    groupId: z.string().optional().nullable(),
    departmentId: z.string().optional().nullable(),
    unitId: z.string().optional().nullable(),
});

export const requestUpdateSchema = requestSchema.partial();
