import { z } from 'zod';

export const vehicleSchema = z.object({
    makeModel: z.string().min(1),
    plateNumber: z.string().min(1),
    chassisNumber: z.string().min(1),
    currentDriver: z.string().optional().nullable(),
    costCenter: z.string().optional().nullable(),
    defaultSupplier: z.string().optional().nullable(),
    currentOdometer: z.coerce.number().optional().default(0),
    lastServiceKM: z.coerce.number().optional().default(0),
    lastServiceDate: z.preprocess((val) => val === '' ? null : val, z.string().nullable().optional()),
    maintenanceIntervalKM: z.coerce.number().optional().default(5000),
    maintenanceIntervalDays: z.coerce.number().optional().default(60),
});

export const maintenanceLogSchema = z.object({
    description: z.string().min(1),
    odometerReading: z.coerce.number().min(0),
    supplier: z.string().optional().nullable(),
    costCenter: z.string().optional().nullable(),
    cost: z.preprocess((val) => (val === '' || val === null || val === undefined) ? null : Number(val), z.number().nullable().optional()),
    serviceDate: z.preprocess((val) => (val === '' || val === null || val === undefined) ? null : val, z.string().nullable().optional()),
});
