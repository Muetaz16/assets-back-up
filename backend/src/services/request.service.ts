import prisma from '../utils/prisma.js';

export class RequestService {
    static async generateRequestNumber() {
        const year = new Date().getFullYear();
        const prefix = `REQ-${year}-`;

        const lastRequest = await prisma.assetRequest.findFirst({
            where: { requestNumber: { startsWith: prefix } },
            orderBy: { requestNumber: 'desc' },
        });

        let nextNumber = 1;
        if (lastRequest) {
            const lastNumber = parseInt(lastRequest.requestNumber.split('-')[2] || '0');
            nextNumber = lastNumber + 1;
        }

        return `${prefix}${nextNumber.toString().padStart(4, '0')}`;
    }

    static async createRequest(data: any) {
        const requestNumber = await this.generateRequestNumber();
        const { items, ...requestData } = data;

        const created = await prisma.assetRequest.create({
            data: {
                ...requestData,
                requestNumber,
                items: {
                    create: items.map((item: any) => ({
                        itemDescription: item.itemDescription,
                        unit: item.unit,
                        requestedQty: Number(item.requestedQty),
                        receivedQty: item.receivedQty ? Number(item.receivedQty) : null,
                        isAsset: item.isAsset,
                        remarks: item.remarks,
                    })),
                },
            },
            include: { items: true },
        });

        // Patch isInStock via raw SQL
        for (const item of items) {
            if (item.isInStock !== undefined && item.isInStock !== null) {
                await prisma.$executeRaw`
                    UPDATE "RequestItem" 
                    SET "isInStock" = ${item.isInStock} 
                    WHERE "requestId" = ${created.id} AND "itemDescription" = ${item.itemDescription}
                `;
            }
        }

        return created;
    }

    // VECTORIZED PATCHING
    static async patchItemsWithStock(requests: any[]) {
        if (!requests || requests.length === 0) return requests;
        
        const requestIds = requests.map(r => r?.id).filter(Boolean);
        if (requestIds.length === 0) return requests;

        try {
            const rawItems: any[] = await prisma.$queryRawUnsafe(
                `SELECT id, "requestId", "isInStock" FROM "RequestItem" WHERE "requestId" IN (${requestIds.map(id => `'${id}'`).join(',')})`
            );

            const stockMap = new Map();
            rawItems.forEach((i: any) => {
                if (i.id) {
                    stockMap.set(String(i.id).toLowerCase(), i.isInStock);
                }
            });
            
            requests.forEach((req: any) => {
                if (req && req.items) {
                    req.items.forEach((item: any) => {
                        const searchId = String(item.id).toLowerCase();
                        if (stockMap.has(searchId)) {
                            const val = stockMap.get(searchId);
                            if (val === null || val === undefined || val === '') {
                                item.isInStock = null;
                            } else {
                                const sVal = String(val).toLowerCase();
                                item.isInStock = (sVal === 'true' || sVal === '1' || sVal === 't' || val === true || val === 1);
                            }
                        } else {
                            item.isInStock = null;
                        }
                    });
                }
            });
        } catch (err) {
            console.error('[Backend] Failed to patch items with stock:', err);
        }
        return requests;
    }

    static async getAllRequests(where: any = {}) {
        const requests = await prisma.assetRequest.findMany({
            where,
            include: { items: true },
            orderBy: { createdAt: 'desc' },
        });

        const requesterIds = [...new Set(requests.map(r => r.requesterId).filter(Boolean))];
        if (requesterIds.length > 0) {
            const rawRequesters: any[] = await prisma.$queryRawUnsafe(`
                SELECT id, "fullName", email FROM "ITUser" WHERE id IN (${requesterIds.map(id => `'${id}'`).join(',')})
            `);
            const reqMap = new Map(rawRequesters.map(u => [u.id, u]));
            requests.forEach((r: any) => {
                r.requester = reqMap.get(r.requesterId) || null;
            });
        }

        return await this.patchItemsWithStock(requests);
    }

    static async getRequestById(id: string) {
        const request = await prisma.assetRequest.findUnique({
            where: { id },
            include: { items: true },
        });

        if (!request) return null;

        const rawRequesters: any[] = await prisma.$queryRawUnsafe(`
            SELECT id, "fullName", email FROM "ITUser" WHERE id = '${request.requesterId}' LIMIT 1
        `);
        (request as any).requester = rawRequesters[0] || null;

        const patched = await this.patchItemsWithStock([request]);
        return patched[0];
    }

    static async updateRequest(id: string, data: any) {
        const { items, ...requestData } = data;

        return await prisma.$transaction(async (tx: any) => {
            const updated = await tx.assetRequest.update({
                where: { id },
                data: requestData,
                include: { items: true },
            });

            const existingItems = await tx.requestItem.findMany({ where: { requestId: id } });
            const usedExistingIds = new Set<string>();

            if (items) {
                for (const itemData of items) {
                    const { id: itemId, ...itemFields } = itemData;
                    let targetId = itemId;

                    if (!targetId || targetId.length < 10) {
                        const match = existingItems.find((ei: any) => 
                            !usedExistingIds.has(ei.id) && 
                            ei.itemDescription.toLowerCase() === itemFields.itemDescription.toLowerCase()
                        );
                        if (match) targetId = match.id;
                    }

                    if (targetId && targetId.length > 10) {
                        usedExistingIds.add(targetId);
                        await tx.requestItem.update({
                            where: { id: targetId },
                            data: {
                                itemDescription: itemFields.itemDescription,
                                unit: itemFields.unit,
                                requestedQty: Number(itemFields.requestedQty),
                                receivedQty: itemFields.receivedQty ? Number(itemFields.receivedQty) : null,
                                isAsset: itemFields.isAsset,
                                remarks: itemFields.remarks,
                            }
                        });

                        if (itemData.isInStock !== undefined && itemData.isInStock !== null) {
                            const boolVal = itemData.isInStock ? 'true' : 'false';
                            await tx.$executeRawUnsafe(`UPDATE "RequestItem" SET "isInStock" = ${boolVal} WHERE id = '${targetId}'`);
                        }
                    } else {
                        const newItem = await tx.requestItem.create({
                            data: {
                                requestId: id,
                                itemDescription: itemFields.itemDescription,
                                unit: itemFields.unit,
                                requestedQty: Number(itemFields.requestedQty),
                                receivedQty: itemFields.receivedQty ? Number(itemFields.receivedQty) : null,
                                isAsset: itemFields.isAsset,
                                remarks: itemFields.remarks,
                            }
                        });

                        if (itemData.isInStock !== undefined && itemData.isInStock !== null) {
                            const boolVal = itemData.isInStock ? 'true' : 'false';
                            await tx.$executeRawUnsafe(`UPDATE "RequestItem" SET "isInStock" = ${boolVal} WHERE id = '${newItem.id}'`);
                        }
                    }
                }
            }

            const finalized = await tx.assetRequest.findUnique({
                where: { id },
                include: { items: true }
            });
            
            if (finalized) {
                const rawRequesters: any[] = await tx.$queryRawUnsafe(`
                    SELECT id, "fullName", email FROM "ITUser" WHERE id = '${finalized.requesterId}' LIMIT 1
                `);
                (finalized as any).requester = rawRequesters[0] || null;
            }

            const patched = await this.patchItemsWithStock([finalized]);
            return patched[0] || updated;
        });
    }

    static async deleteRequest(id: string) {
        return await prisma.assetRequest.delete({ where: { id } });
    }
}
