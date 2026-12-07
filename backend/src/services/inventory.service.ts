import prisma from '../utils/prisma.js';

/**
 * Common logic for generating formatted sequence codes
 */
async function generateCode(prefix: string, modelName: 'storeOrder' | 'dispatchOrder'): Promise<string> {
    const year = new Date().getFullYear();
    // @ts-ignore - dynamic access
    const count = await prisma[modelName].count();
    const seq = (count + 1).toString().padStart(4, '0');
    return `${prefix}-${year}-${seq}`;
}

export const generateOrderCode = () => generateCode('SO', 'storeOrder');
export const generateDispatchCode = () => generateCode('DV', 'dispatchOrder');

export class InventoryService {
    /**
     * Optimized retrieval of supply orders with items and categories
     */
    static async getAllOrders(filters: any) {
        const { search, categoryId, status, page, take } = filters;
        const takeNum = Math.max(1, parseInt(take as string) || 20);
        const pageNum = Math.max(1, parseInt(page as string) || 1);
        const skipNum = (pageNum - 1) * takeNum;

        const itemWhere: any = {};
        if (categoryId) itemWhere.categoryId = categoryId;
        if (search?.trim()) {
            const s = search.trim();
            itemWhere.OR = [
                { brand: { contains: s, mode: 'insensitive' } },
                { model: { contains: s, mode: 'insensitive' } },
                { product: { name: { contains: s, mode: 'insensitive' } } },
            ];
        }

        const andFilters: any[] = [];
        if (Object.keys(itemWhere).length > 0) andFilters.push({ items: { some: itemWhere } });

        if (status === 'in_stock') {
            andFilters.push({ items: { some: { remainingQuantity: { gt: 0 } } } });
        } else if (status === 'fully_moved') {
            andFilters.push({ items: { some: { remainingQuantity: { lt: prisma.storeItem.fields.quantity } } } });
        }

        const orderWhere = andFilters.length > 0 ? { AND: andFilters } : {};

        const [orders, total] = await Promise.all([
            prisma.storeOrder.findMany({
                where: orderWhere,
                include: {
                    items: {
                        where: Object.keys(itemWhere).length > 0 ? itemWhere : undefined,
                        include: { category: true, product: true },
                        orderBy: { createdAt: 'asc' },
                    }
                },
                skip: skipNum,
                take: takeNum,
                orderBy: { createdAt: 'desc' },
            }),
            prisma.storeOrder.count({ where: orderWhere }),
        ]);

        return { orders, total: Number(total) };
    }

    /**
     * Atomic creation of supply orders using pre-fetched product data
     */
    static async createOrder(data: { items: any[], notes?: string, supplyDate?: string | Date, supplierName?: string }) {
        const { items, notes, supplyDate, supplierName } = data;
        const orderCode = await generateOrderCode();

        const productIds = Array.from(new Set(items.map(i => i.productId).filter(Boolean)));
        const products = await prisma.storeProduct.findMany({
            where: { id: { in: productIds as string[] } }
        });
        const productMap = new Map(products.map(p => [p.id, p]));

        return await prisma.$transaction(async (tx) => {
            const order = await tx.storeOrder.create({
                data: { 
                    orderCode,
                    notes: notes || null,
                    supplyDate: supplyDate ? new Date(supplyDate) : new Date(),
                    supplierName: supplierName || null,
                },
            });

            for (const itemData of items) {
                const product = productMap.get(itemData.productId);
                await InventoryService._saveItemWithProduct(itemData, tx, order.id, product);
            }

            return tx.storeOrder.findUnique({
                where: { id: order.id },
                include: { items: { include: { category: true } } }
            });
        });
    }

    private static async _saveItemWithProduct(data: any, tx: any, storeOrderId: string, product?: any) {
        const { quantity, purchaseDate, batchSerialized, serialPrefix, startNumber, productId, ...rest } = data;
        const totalQty = Number(quantity);

        const brand = product?.brand || data.brand;
        const model = product?.name || data.model;

        if (!data.categoryId) throw new Error('Category is required');

        const commonData = {
            ...rest,
            brand,
            model,
            unitOfMeasure: product?.unitOfMeasure || data.unitOfMeasure || null,
            productId: productId || null,
            storeOrderId,
            purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
        };

        if (batchSerialized && totalQty > 0) {
            const start = Number(startNumber) || 0;
            const dataToCreate = [];
            for (let i = 0; i < totalQty; i++) {
                const serialNum = (start + i).toString().padStart(startNumber?.length || 1, '0');
                dataToCreate.push({
                    ...commonData,
                    isSerialized: true,
                    serialNumber: `${serialPrefix || ''}${serialNum}`,
                    quantity: 1,
                    remainingQuantity: 1,
                });
            }
            await tx.storeItem.createMany({ data: dataToCreate });
            return;
        }

        await tx.storeItem.create({
            data: {
                ...commonData,
                isSerialized: false,
                serialNumber: null,
                quantity: totalQty,
                remainingQuantity: totalQty,
            },
        });
    }

    static async dispatchItems(itemsToDispatch: { id: string, quantityToMove: number }[], manualData: any) {
        return await prisma.$transaction(async (tx) => {
            const updatedItems = [];
            for (const reqItem of itemsToDispatch) {
                const item = await tx.storeItem.findUnique({ 
                    where: { id: reqItem.id },
                    include: { category: true } 
                });
                if (!item) throw new Error(`Item ${reqItem.id} not found`);
                if (item.remainingQuantity < reqItem.quantityToMove) {
                    throw new Error(`Insufficient stock for ${item.brand || item.model}`);
                }

                const updated = await tx.storeItem.update({
                    where: { id: reqItem.id },
                    data: { remainingQuantity: { decrement: reqItem.quantityToMove } }
                });
                updatedItems.push({ ...updated, quantityToMove: reqItem.quantityToMove, category: item.category });
            }

            const voucherCode = await generateDispatchCode();
            await InventoryService.createHandoverOrder(tx, {
                voucherCode,
                ...manualData,
                items: updatedItems,
            });

            return { updatedItems, voucherCode };
        });
    }

    static async manualMove(itemId: string, quantity: number, handoverData?: { recipientName: string, department: string, unit: string, type?: string }) {
        return await prisma.$transaction(async (tx) => {
            const item = await tx.storeItem.findUnique({ where: { id: itemId }, include: { category: true } });
            if (!item) throw new Error('Item not found');
            if (item.remainingQuantity < quantity) throw new Error('Insufficient stock');

            const updated = await tx.storeItem.update({
                where: { id: itemId },
                data: { remainingQuantity: { decrement: quantity } }
            });

            if (handoverData) {
                const voucherCode = await generateDispatchCode();
                await InventoryService.createHandoverOrder(tx, {
                    voucherCode,
                    ...handoverData,
                    items: [{ ...item, quantityToMove: quantity }],
                });
            }

            return updated;
        });
    }

    static async createHandoverOrder(tx: any, data: any) {
        const { voucherCode, recipientName, department, unit, items, type } = data;
        return await tx.dispatchOrder.create({
            data: {
                voucherCode,
                recipientName,
                department,
                unit,
                type: type || 'HANDOVER',
                items: {
                    create: items.map((item: any) => ({
                        storeItemId: item.id,
                        brand: item.brand,
                        model: item.model,
                        quantity: item.quantityToMove,
                    }))
                }
            }
        });
    }

    static async getHandoverRequests(filters: any) {
        return await prisma.handoverRequest.findMany({
            where: { status: 'PENDING' },
            include: { employee: true },
            orderBy: { createdAt: 'desc' }
        });
    }

    static async fulfillHandoverRequest(requestId: string, itemMappings: any[], voucherData: any) {
        return await prisma.$transaction(async (tx) => {
            const request = await tx.handoverRequest.findUnique({ where: { id: requestId } });
            if (!request) throw new Error('Request not found');

            const updatedItems = [];
            for (const map of itemMappings) {
                const item = await tx.storeItem.findUnique({ where: { id: map.storeItemId } });
                if (!item || item.remainingQuantity < map.quantity) throw new Error('Insufficient stock for mapping');

                const updated = await tx.storeItem.update({
                    where: { id: map.storeItemId },
                    data: { remainingQuantity: { decrement: map.quantity } }
                });
                updatedItems.push({ ...updated, quantityToMove: map.quantity });
            }

            const voucherCode = await generateDispatchCode();
            await InventoryService.createHandoverOrder(tx, {
                voucherCode,
                ...voucherData,
                items: updatedItems,
            });

            await tx.handoverRequest.update({
                where: { id: requestId },
                data: { status: 'FULFILLED' }
            });

            return { updatedItems, voucherCode };
        });
    }

    static async getHandoverHistory(filters: any) {
        return await prisma.dispatchOrder.findMany({
            include: { items: true },
            orderBy: { createdAt: 'desc' }
        });
    }

    static async getHandoverOrderById(id: string) {
        return await prisma.dispatchOrder.findUnique({
            where: { id },
            include: { items: true }
        });
    }

    static async getAllItemsForExport(type: 'in_stock' | 'dispatched') {
        const where: any = {};
        if (type === 'in_stock') where.remainingQuantity = { gt: 0 };
        else if (type === 'dispatched') where.remainingQuantity = { lt: prisma.storeItem.fields.quantity };

        return await prisma.storeItem.findMany({
            where,
            include: { category: true, storeOrder: true },
            orderBy: { createdAt: 'desc' }
        });
    }

    static async deleteHandover(id: string) {
        return await prisma.$transaction(async (tx) => {
            const handover = await tx.dispatchOrder.findUnique({
                where: { id },
                include: { items: true }
            });
            if (!handover) throw new Error('Handover not found');

            // Restore stock for each item if storeItemId is present
            for (const item of handover.items) {
                if (item.storeItemId) {
                    await tx.storeItem.update({
                        where: { id: item.storeItemId },
                        data: { remainingQuantity: { increment: item.quantity } }
                    });
                }
            }

            return await tx.dispatchOrder.delete({ where: { id } });
        });
    }

    static async deleteOrder(id: string) {
        return await prisma.$transaction(async (tx) => {
            // Delete all items associated with this order
            await tx.storeItem.deleteMany({
                where: { storeOrderId: id }
            });
            // Delete the order itself
            return await tx.storeOrder.delete({ where: { id } });
        });
    }

    static async deleteItem(id: string) {
        return await prisma.storeItem.delete({ where: { id } });
    }

    static async getFlatItems(filters: any) {
        const { search, categoryId, status, page, take } = filters;
        const takeNum = Math.max(1, parseInt(take as string) || 20);
        const pageNum = Math.max(1, parseInt(page as string) || 1);
        const skipNum = (pageNum - 1) * takeNum;

        const where: any = {};
        if (categoryId) where.categoryId = categoryId;
        if (search?.trim()) {
            const s = search.trim();
            where.OR = [
                { brand: { contains: s, mode: 'insensitive' } },
                { model: { contains: s, mode: 'insensitive' } },
            ];
        }
        if (status === 'in_stock') where.remainingQuantity = { gt: 0 };

        const [items, total] = await Promise.all([
            prisma.storeItem.findMany({
                where,
                include: { category: true, storeOrder: true },
                skip: skipNum,
                take: takeNum,
                orderBy: { createdAt: 'desc' }
            }),
            prisma.storeItem.count({ where })
        ]);

        return { items, total };
    }
}
