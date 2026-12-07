import { z } from 'zod';

export const assignmentSchema = z.object({
    assetId: z.string().uuid(),
    employeeId: z.preprocess((val) => val === '' ? null : val, z.string().uuid().nullable().optional()),
    conditionNotes: z.string().optional(),
    accountable: z.string().optional(),
    responsible: z.string().optional(),
    company: z.string().optional(),
    companyId: z.preprocess((val) => val === '' ? null : val, z.string().uuid().nullable().optional()),
    department: z.string().optional(),
    departmentId: z.preprocess((val) => val === '' ? null : val, z.string().uuid().nullable().optional()),
    unit: z.string().optional(),
    unitId: z.preprocess((val) => val === '' ? null : val, z.string().uuid().nullable().optional()),
    officeId: z.preprocess((val) => val === '' ? null : val, z.string().uuid().nullable().optional()),
    subLocation: z.string().optional(),
    requestNo: z.string().optional(),
    assignedDate: z.string().optional(),
});
