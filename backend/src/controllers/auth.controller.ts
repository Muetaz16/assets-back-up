import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
import { z } from 'zod';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = loginSchema.parse(req.body);
        const emailVal = email.replace(/'/g, "''");
        const users: any[] = await prisma.$queryRawUnsafe(`
            SELECT * FROM "ITUser" WHERE "email" = '${emailVal}' LIMIT 1
        `);
        const user = users[0];

        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { 
                id: user.id, 
                role: user.role,
                groupId: user.groupId,
                departmentId: user.departmentId,
                unitId: user.unitId,
                department: user.department,
                unit: user.unit,
                canViewAssets: user.canViewAssets,
                canViewEmployees: user.canViewEmployees,
                canViewAssignments: user.canViewAssignments,
                canViewReports: user.canViewReports,
                canApproveAsDeptHead: user.canApproveAsDeptHead,
                canApproveAsOOSD: user.canApproveAsOOSD,
                canApproveAsAssetManager: user.canApproveAsAssetManager,
                canManageUsers: user.canManageUsers,
                canEditAssets: user.canEditAssets,
                canEditEmployees: user.canEditEmployees,
                canEditAssignments: user.canEditAssignments,
                canViewArchive: user.canViewArchive,
                canManageArchive: user.canManageArchive,
                canEditArchive: user.canEditArchive,
                canViewStore: user.canViewStore,
                canManageStore: user.canManageStore,
                canViewVehicles: user.canViewVehicles,
                canEditVehicles: user.canEditVehicles,
                canManageOrganization: user.canManageOrganization
            },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                unit: user.unit,
                groupId: user.groupId,
                departmentId: user.departmentId,
                unitId: user.unitId,
                officeId: user.officeId,
                canViewAssets: user.canViewAssets,
                canViewEmployees: user.canViewEmployees,
                canViewAssignments: user.canViewAssignments,
                canViewReports: user.canViewReports,
                canApproveAsDeptHead: user.canApproveAsDeptHead,
                canApproveAsOOSD: user.canApproveAsOOSD,
                canApproveAsAssetManager: user.canApproveAsAssetManager,
                canManageUsers: user.canManageUsers,
                canEditAssets: user.canEditAssets,
                canEditEmployees: user.canEditEmployees,
                canEditAssignments: user.canEditAssignments,
                canViewArchive: user.canViewArchive,
                canManageArchive: user.canManageArchive,
                canEditArchive: user.canEditArchive,
                canViewStore: user.canViewStore,
                canManageStore: user.canManageStore,
                canViewVehicles: user.canViewVehicles,
                canEditVehicles: user.canEditVehicles,
                canManageOrganization: user.canManageOrganization
            },
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ errors: error.errors });
        }
        res.status(500).json({ message: 'Internal server error' });
    }
};

export const getMe = async (req: any, res: Response) => {
    try {
        const users: any[] = await prisma.$queryRawUnsafe(`
            SELECT id, "fullName", email, role, department, unit, "groupId", "departmentId", "unitId", "officeId", 
                   "canViewAssets", "canViewEmployees", "canViewAssignments", "canViewReports", 
                   "canApproveAsDeptHead", "canApproveAsOOSD", "canApproveAsAssetManager", "canManageUsers",
                   "canEditAssets", "canEditEmployees", "canEditAssignments", "canViewArchive", "canManageArchive", "canEditArchive",
                   "canViewStore", "canManageStore", "canViewVehicles", "canEditVehicles", "canManageOrganization"
            FROM "ITUser" 
            WHERE id = '${req.user.id}' 
            LIMIT 1
        `);
        const userOrNull = users[0];

        if (!userOrNull) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json(userOrNull);
    } catch (error) {
        res.status(500).json({ message: 'Internal server error' });
    }
};

const emptyToNull = (val: any) => (val === '' ? null : val);

const userSchema = z.object({
    fullName: z.string().min(1),
    email: z.string().email(),
    password: z.preprocess(v => v === '' ? undefined : v, z.string().min(6).optional()),
    role: z.enum(['ADMIN', 'ASSET_MANAGER', 'DEPT_HEAD', 'UNIT_MEMBER', 'OOSD', 'HEAD_DIRECTOR', 'ARCHIVIST', 'SUPER_ADMIN', 'HEAD_DEPARTMENT', 'HEAD_UNIT', 'HR_MANAGER', 'EMPLOYEE', 'PERSONNEL']),
    department: z.preprocess(emptyToNull, z.string().optional().nullable()),
    unit: z.preprocess(emptyToNull, z.string().optional().nullable()),
    groupId: z.preprocess(emptyToNull, z.string().optional().nullable()),
    departmentId: z.preprocess(emptyToNull, z.string().optional().nullable()),
    unitId: z.preprocess(emptyToNull, z.string().optional().nullable()),
    officeId: z.preprocess(emptyToNull, z.string().optional().nullable()),
    canViewAssets: z.boolean().optional(),
    canViewEmployees: z.boolean().optional(),
    canViewAssignments: z.boolean().optional(),
    canViewReports: z.boolean().optional(),
    canApproveAsDeptHead: z.boolean().optional(),
    canApproveAsOOSD: z.boolean().optional(),
    canApproveAsAssetManager: z.boolean().optional(),
    canManageUsers: z.boolean().optional(),
    canEditAssets: z.boolean().optional(),
    canEditEmployees: z.boolean().optional(),
    canEditAssignments: z.boolean().optional(),
    canViewArchive: z.boolean().optional(),
    canManageArchive: z.boolean().optional(),
    canEditArchive: z.boolean().optional(),
    canViewStore: z.boolean().optional(),
    canManageStore: z.boolean().optional(),
    canViewVehicles: z.boolean().optional(),
    canEditVehicles: z.boolean().optional(),
    canManageOrganization: z.boolean().optional(),
});

export const getUsers = async (req: Request, res: Response) => {
    try {
        // BYPASS PRISMA: findMany crashes on HEAD_DIRECTOR
        const users: any[] = await prisma.$queryRawUnsafe(`
            SELECT id, "fullName", email, role, department, unit, "groupId", "departmentId", "unitId", "officeId", "createdAt",
                   "canViewAssets", "canViewEmployees", "canViewAssignments", "canViewReports", 
                   "canApproveAsDeptHead", "canApproveAsOOSD", "canApproveAsAssetManager", "canManageUsers",
                   "canEditAssets", "canEditEmployees", "canEditAssignments", "canViewArchive", "canManageArchive", "canEditArchive",
                   "canViewStore", "canManageStore", "canViewVehicles", "canEditVehicles", "canManageOrganization"
            FROM "ITUser" 
            ORDER BY "createdAt" DESC
        `);

        res.json(users);
    } catch (error) {
        console.error('getUsers error:', error);
        res.status(500).json({ message: 'Error fetching users' });
    }
};

export const createUser = async (req: Request, res: Response) => {
    try {
        const data = userSchema.parse(req.body);
        if (!data.password) return res.status(400).json({ message: 'Password is required for new users' });

        const passwordHash = await bcrypt.hash(data.password, 10);
        const id = crypto.randomUUID();

        // BYPASS PRISMA VALIDATION: Use Raw SQL for insertion because prisma generate is broken
        await prisma.$executeRawUnsafe(`
            INSERT INTO "ITUser" ("id", "fullName", "email", "passwordHash", "role", "department", "unit", "groupId", "departmentId", "unitId", "officeId", "createdAt",
                                 "canViewAssets", "canViewEmployees", "canViewAssignments", "canViewReports", 
                                 "canApproveAsDeptHead", "canApproveAsOOSD", "canApproveAsAssetManager", "canManageUsers",
                                 "canEditAssets", "canEditEmployees", "canEditAssignments", "canViewArchive", "canManageArchive", "canEditArchive",
                                 "canViewStore", "canManageStore", "canViewVehicles", "canEditVehicles", "canManageOrganization")
            VALUES (
                '${id}', 
                ${data.fullName ? `'${data.fullName.replace(/'/g, "''")}'` : 'NULL'}, 
                '${data.email.replace(/'/g, "''")}', 
                '${passwordHash}', 
                '${data.role}', 
                ${data.department ? `'${data.department.replace(/'/g, "''")}'` : 'NULL'}, 
                ${data.unit ? `'${data.unit.replace(/'/g, "''")}'` : 'NULL'}, 
                ${data.groupId ? `'${data.groupId}'` : 'NULL'}, 
                ${data.departmentId ? `'${data.departmentId}'` : 'NULL'}, 
                ${data.unitId ? `'${data.unitId}'` : 'NULL'},
                ${data.officeId ? `'${data.officeId}'` : 'NULL'},
                NOW(),
                ${!!data.canViewAssets}, ${!!data.canViewEmployees}, ${!!data.canViewAssignments}, ${!!data.canViewReports},
                ${!!data.canApproveAsDeptHead}, ${!!data.canApproveAsOOSD}, ${!!data.canApproveAsAssetManager}, ${!!data.canManageUsers},
                ${!!data.canEditAssets}, ${!!data.canEditEmployees}, ${!!data.canEditAssignments},
                ${!!data.canViewArchive}, ${!!data.canManageArchive}, ${!!data.canEditArchive},
                ${!!data.canViewStore}, ${!!data.canManageStore}, ${!!data.canViewVehicles}, ${!!data.canEditVehicles}, ${!!data.canManageOrganization}
            )
        `);

        const results: any[] = await prisma.$queryRawUnsafe(`
            SELECT id, "fullName", email, role, department, unit, "groupId", "departmentId", "unitId", "officeId",
                   "canViewAssets", "canViewEmployees", "canViewAssignments", "canViewReports", 
                   "canApproveAsDeptHead", "canApproveAsOOSD", "canApproveAsAssetManager", "canManageUsers",
                   "canEditAssets", "canEditEmployees", "canEditAssignments", "canViewArchive", "canManageArchive", "canEditArchive", "canViewStore", "canManageStore", "canViewVehicles", "canEditVehicles", "canManageOrganization"
            FROM "ITUser" 
            WHERE id = '${id}'
        `);
        const user = results[0];

        res.status(201).json(user);
    } catch (error) {
        if (error instanceof z.ZodError) return res.status(400).json({ errors: error.errors });
        console.error('Create User Error:', error);
        res.status(500).json({ message: 'Error creating user' });
    }
};

export const updateUser = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const data = userSchema.partial().parse(req.body);

        let updateData: any = { ...data };
        delete updateData.password;
        const pHash = data.password ? await bcrypt.hash(data.password, 10) : null;

        // BYPASS PRISMA VALIDATION: Use Raw SQL for updates
        await prisma.$executeRawUnsafe(`
            UPDATE "ITUser" 
            SET "fullName" = ${data.fullName ? `'${data.fullName.replace(/'/g, "''")}'` : '"fullName"'},
                "email" = ${data.email ? `'${data.email.replace(/'/g, "''")}'` : '"email"'},
                "role" = ${data.role ? `'${data.role}'` : '"role"'},
                "passwordHash" = ${pHash ? `'${pHash}'` : '"passwordHash"'},
                "department" = ${data.department !== undefined ? (data.department ? `'${data.department.replace(/'/g, "''")}'` : 'NULL') : '"department"'},
                "unit" = ${data.unit !== undefined ? (data.unit ? `'${data.unit.replace(/'/g, "''")}'` : 'NULL') : '"unit"'},
                "groupId" = ${data.groupId !== undefined ? (data.groupId ? `'${data.groupId}'` : 'NULL') : '"groupId"'},
                "departmentId" = ${data.departmentId !== undefined ? (data.departmentId ? `'${data.departmentId}'` : 'NULL') : '"departmentId"'},
                "unitId" = ${data.unitId !== undefined ? (data.unitId ? `'${data.unitId}'` : 'NULL') : '"unitId"'},
                "officeId" = ${data.officeId !== undefined ? (data.officeId ? `'${data.officeId}'` : 'NULL') : '"officeId"'},
                "canViewAssets" = ${data.canViewAssets !== undefined ? !!data.canViewAssets : '"canViewAssets"'},
                "canViewEmployees" = ${data.canViewEmployees !== undefined ? !!data.canViewEmployees : '"canViewEmployees"'},
                "canViewAssignments" = ${data.canViewAssignments !== undefined ? !!data.canViewAssignments : '"canViewAssignments"'},
                "canViewReports" = ${data.canViewReports !== undefined ? !!data.canViewReports : '"canViewReports"'},
                "canApproveAsDeptHead" = ${data.canApproveAsDeptHead !== undefined ? !!data.canApproveAsDeptHead : '"canApproveAsDeptHead"'},
                "canApproveAsOOSD" = ${data.canApproveAsOOSD !== undefined ? !!data.canApproveAsOOSD : '"canApproveAsOOSD"'},
                "canApproveAsAssetManager" = ${data.canApproveAsAssetManager !== undefined ? !!data.canApproveAsAssetManager : '"canApproveAsAssetManager"'},
                "canManageUsers" = ${data.canManageUsers !== undefined ? !!data.canManageUsers : '"canManageUsers"'},
                "canEditAssets" = ${data.canEditAssets !== undefined ? !!data.canEditAssets : '"canEditAssets"'},
                "canEditEmployees" = ${data.canEditEmployees !== undefined ? !!data.canEditEmployees : '"canEditEmployees"'},
                "canEditAssignments" = ${data.canEditAssignments !== undefined ? !!data.canEditAssignments : '"canEditAssignments"'},
                "canViewArchive" = ${data.canViewArchive !== undefined ? !!data.canViewArchive : '"canViewArchive"'},
                "canManageArchive" = ${data.canManageArchive !== undefined ? !!data.canManageArchive : '"canManageArchive"'},
                "canEditArchive" = ${data.canEditArchive !== undefined ? !!data.canEditArchive : '"canEditArchive"'},
                "canViewStore" = ${data.canViewStore !== undefined ? !!data.canViewStore : '"canViewStore"'},
                "canManageStore" = ${data.canManageStore !== undefined ? !!data.canManageStore : '"canManageStore"'},
                "canViewVehicles" = ${data.canViewVehicles !== undefined ? !!data.canViewVehicles : '"canViewVehicles"'},
                "canEditVehicles" = ${data.canEditVehicles !== undefined ? !!data.canEditVehicles : '"canEditVehicles"'},
                "canManageOrganization" = ${data.canManageOrganization !== undefined ? !!data.canManageOrganization : '"canManageOrganization"'}
            WHERE id = '${id}'
        `);

        // Fetch back for the response using Raw SQL
        const results: any[] = await prisma.$queryRawUnsafe(`
            SELECT id, "fullName", email, role, department, unit, "groupId", "departmentId", "unitId", "officeId",
                   "canViewAssets", "canViewEmployees", "canViewAssignments", "canViewReports", 
                   "canApproveAsDeptHead", "canApproveAsOOSD", "canApproveAsAssetManager", "canManageUsers",
                   "canEditAssets", "canEditEmployees", "canEditAssignments", "canViewArchive", "canManageArchive", "canEditArchive",
                   "canViewStore", "canManageStore", "canViewVehicles", "canEditVehicles", "canManageOrganization"
            FROM "ITUser" 
            WHERE id = '${id}'
        `);
        const user = results[0];

        res.json(user);
    } catch (error) {
        if (error instanceof z.ZodError) return res.status(400).json({ errors: error.errors });
        console.error('updateUser error:', error);
        res.status(500).json({ message: 'Error updating user' });
    }
};

export const deleteUser = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await prisma.$executeRawUnsafe(`DELETE FROM "ITUser" WHERE id = '${id}'`);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Error deleting user' });
    }
};
