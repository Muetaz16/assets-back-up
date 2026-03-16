import prisma from '../utils/prisma.js';

export const generateRequestNumber = async () => {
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
};

export const createRequest = async (data: any) => {
    const requestNumber = await generateRequestNumber();
    const { items, ...requestData } = data;

    return await prisma.assetRequest.create({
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
};

export const getAllRequests = async () => {
    return await prisma.assetRequest.findMany({
        include: { items: true },
        orderBy: { createdAt: 'desc' },
    });
};

export const getRequestById = async (id: string) => {
    return await prisma.assetRequest.findUnique({
        where: { id },
        include: { items: true },
    });
};

export const updateRequest = async (id: string, data: any) => {
    const { items, ...requestData } = data;

    return await prisma.$transaction(async (tx: any) => {
        if (items) {
            await tx.requestItem.deleteMany({ where: { requestId: id } });
        }

        return await tx.assetRequest.update({
            where: { id },
            data: {
                ...requestData,
                ...(items && {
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
                }),
            },
            include: { items: true },
        });
    });
};

export const deleteRequest = async (id: string) => {
    return await prisma.assetRequest.delete({ where: { id } });
};
