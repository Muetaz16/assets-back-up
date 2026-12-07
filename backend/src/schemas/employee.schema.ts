import { z } from 'zod';

export const employeeSchema = z.object({
    fullName: z.string().min(1),
    department: z.string().min(1),
    country: z.string().min(1),
    employeeCode: z.string().min(1),
});

export const employeeUpdateSchema = employeeSchema.partial();
