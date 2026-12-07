// @ts-nocheck
import prisma from '../utils/prisma.js';
import { DocumentStatus, Prisma } from '@prisma/client';
import { generateDocumentCode } from '../utils/codeGenerator';


export class DocumentService {
    static async createDocument(data: {
        title: string;
        createdBy?: string;
        groupId?: string;
        officeId?: string;
        departmentId?: string;
        unitId?: string;
        documentTypeId: string;
    }, user: { id: string; role: string; departmentId?: string; fullName: string }) {
        
        if (!data.title || data.title.trim().length === 0) {
            throw new Error('Document title is required.');
        }

        const authorName = data.createdBy || user.fullName || 'System';

        return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
            // 1. Get Metadata including Short Codes
            const [group, office, department, unit, docType] = await Promise.all([
                data.groupId ? tx.group.findUnique({ where: { id: data.groupId } }) : Promise.resolve(null),
                data.officeId ? tx.office.findUnique({ where: { id: data.officeId } }) : Promise.resolve(null),
                data.departmentId ? tx.department.findUnique({ where: { id: data.departmentId } }) : Promise.resolve(null),
                data.unitId ? tx.unit.findUnique({ where: { id: data.unitId } }) : Promise.resolve(null),
                tx.documentType.findUnique({ where: { id: data.documentTypeId } }),
            ]);

            if (!docType) {
                throw new Error('Required Document Type not found');
            }

            // 2. Find the SCOPED MAX(serial_number)
            // Sequence: IPH - [OFFICE] - [DEPT] - [UNIT] - [TYPE] - [SERIAL]
            let findFilter: Prisma.DocumentWhereInput = {};
            if (data.unitId) {
                findFilter = { unitId: data.unitId };
            } else if (data.departmentId) {
                findFilter = { departmentId: data.departmentId, unitId: null };
            } else if (data.officeId) {
                findFilter = { officeId: data.officeId, departmentId: null, unitId: null };
            } else if (data.groupId) {
                findFilter = { groupId: data.groupId, officeId: null, departmentId: null, unitId: null };
            } else {
                findFilter = { groupId: null, officeId: null, departmentId: null, unitId: null };
            }

            const lastDoc = await tx.document.findFirst({
                where: findFilter,
                orderBy: { serialNumber: 'desc' },
            });

            const nextSerial = lastDoc ? lastDoc.serialNumber + 1 : 1;

            // 3. Generate Code using the new format
            const documentCode = generateDocumentCode({
                groupCode: group?.shortCode || undefined,
                officeCode: office?.shortCode || undefined,
                deptCode: department?.shortCode || undefined,
                unitCode: unit?.shortCode || undefined,
                typeCode: docType.shortCode,
                serial: nextSerial,
                revision: 0
            });

            // 4. Create Document
            const document = await tx.document.create({
                data: {
                    title: data.title,
                    documentCode,
                    groupId: data.groupId || null,
                    officeId: data.officeId || null,
                    departmentId: data.departmentId || null,
                    unitId: data.unitId || null,
                    documentTypeId: data.documentTypeId,
                    serialNumber: nextSerial,
                    revisionNumber: 0,
                    status: 'Active',
                    createdBy: authorName,
                    createdById: user.id
                },
            });

            return document;
        });
    }

    static async createRevision(documentId: string, user: { id: string; role: string; fullName: string }) {
        const authorName = user.fullName || 'System';
        return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
            const currentDoc = await tx.document.findUnique({
                where: { id: documentId },
                include: {
                    group: true,
                    Office: true,
                    department: true,
                    unit: true,
                    documentType: true
                },
            });

            if (!currentDoc) throw new Error('Document not found');

            if (currentDoc.status === 'Obsolete' || currentDoc.status === 'Archived') {
                throw new Error('Cannot revise obsolete or archived document');
            }

            if (currentDoc.revisionNumber >= 9) {
                throw new Error('Maximum revision limit reached (R09).');
            }

            // Mark old document as Obsolete
            await tx.document.update({
                where: { id: documentId },
                data: { status: 'Obsolete' },
            });

            const nextRevision = currentDoc.revisionNumber + 1;

            const newCode = generateDocumentCode({
                groupCode: currentDoc.group?.shortCode || undefined,
                officeCode: currentDoc.Office?.shortCode || undefined,
                deptCode: currentDoc.department?.shortCode || undefined,
                unitCode: currentDoc.unit?.shortCode || undefined,
                typeCode: currentDoc.documentType.shortCode,
                serial: currentDoc.serialNumber,
                revision: nextRevision
            });

            const newDoc = await tx.document.create({
                data: {
                    title: currentDoc.title,
                    documentCode: newCode,
                    groupId: currentDoc.groupId,
                    officeId: currentDoc.officeId,
                    departmentId: currentDoc.departmentId,
                    unitId: currentDoc.unitId,
                    documentTypeId: currentDoc.documentTypeId,
                    serialNumber: currentDoc.serialNumber,
                    revisionNumber: nextRevision,
                    status: 'Active',
                    createdBy: authorName,
                    createdById: user.id
                },
            });

            return newDoc;
        });
    }

    static async updateDocument(id: string, data: { title?: string; fileName?: string; fileUrl?: string; status?: DocumentStatus }) {
        return await prisma.document.update({
            where: { id },
            data
        });
    }

    static async listDocumentTypes() {
        return await prisma.documentType.findMany({
            orderBy: { name: 'asc' }
        });
    }

    static async createDocumentType(data: { name: string; shortCode: string }) {
        return await prisma.documentType.create({
            data
        });
    }

    static async findByCode(documentCode: string) {
        return await prisma.document.findUnique({
            where: { documentCode },
            include: {
                group: true,
                Office: true,
                department: true,
                unit: true,
                documentType: true,
            },
        });
    }

    static async listDocuments(params: {
        limit?: number;
        offset?: number;
        search?: string;
        groupId?: string;
        officeId?: string;
        departmentId?: string;
        unitId?: string;
        documentTypeId?: string;
    } = {}) {
        const { limit, offset, search, groupId, officeId, departmentId, unitId, documentTypeId } = params;

        const where: Prisma.DocumentWhereInput = {};

        if (search) {
            const searchLow = search.toLowerCase();
            where.OR = [
                { title: { contains: searchLow, mode: 'insensitive' } },
                { documentCode: { contains: searchLow, mode: 'insensitive' } },
                { createdBy: { contains: searchLow, mode: 'insensitive' } },
                { department: { name: { contains: searchLow, mode: 'insensitive' } } },
                { unit: { name: { contains: searchLow, mode: 'insensitive' } } },
            ];
        }

        if (groupId) where.groupId = groupId;
        if (officeId) where.officeId = officeId;
        if (departmentId) where.departmentId = departmentId;
        if (unitId) where.unitId = unitId;
        if (documentTypeId) where.documentTypeId = documentTypeId;

        const [data, total] = await Promise.all([
            prisma.document.findMany({
                where,
                include: {
                    group: true,
                    Office: true,
                    department: true,
                    unit: true,
                    documentType: true,
                },
                orderBy: { createdAt: 'desc' },
                take: limit || 50,
                skip: offset || 0,
            }),
            prisma.document.count({ where })
        ]);

        return { data, total };
    }

    static async getById(id: string) {
        return await prisma.document.findUnique({
            where: { id },
            include: {
                group: true,
                Office: true,
                department: true,
                unit: true,
                documentType: true,
            }
        });
    }

    static async deleteDocument(id: string) {
        return await prisma.document.delete({ where: { id } });
    }
}
