import { Request, Response } from 'express';
import { InventoryService } from '../services/inventory.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';
import prisma from '../utils/prisma.js';

import { InventoryExportService } from '../services/inventoryExport.service.js';
import { generateDispatchCode } from '../services/inventory.service.js';

export const getOrders = async (req: Request, res: Response) => {
    try {
        const result = await InventoryService.getAllOrders(req.query);
        res.json(result);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching store orders' });
    }
};

export const getFlatItems = async (req: Request, res: Response) => {
    try {
        const result = await InventoryService.getFlatItems(req.query);
        res.json(result);
    } catch (error) {
        console.error('Inventory flat list error:', error);
        res.status(500).json({ message: 'Error fetching items' });
    }
};

export const bulkDispatch = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?.canManageStore && req.user?.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Permission denied' });
        }

        const { items, manualData } = req.body; 
        // items should be [{ id, quantityToMove }]
        
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ message: 'No items selected' });
        }

        // 1. Process dispatch in service
        const result = await InventoryService.dispatchItems(items, manualData);

        // 2. Generate the bulk voucher
        const buffer = await InventoryExportService.generateBulkDispatchVoucher(result.updatedItems, {
            ...manualData,
            voucherCode: result.voucherCode 
        });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename=Voucher-${result.voucherCode}.docx`);
        
        return res.send(buffer);
    } catch (error: any) {
        console.error('Bulk dispatch error:', error);
        res.status(400).json({ message: error.message || 'Error processing bulk dispatch' });
    }
};

export const getHandoverRequests = async (req: Request, res: Response) => {
    try {
        const result = await InventoryService.getHandoverRequests(req.query);
        res.json(result);
    } catch (error) {
        console.error('Handover requests error:', error);
        res.status(500).json({ message: 'Error fetching handover requests' });
    }
};

export const fulfillHandoverRequest = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?.canManageStore && req.user?.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Permission denied' });
        }
        const { id } = req.params;
        const { items, voucherData } = req.body;
        
        const result = await InventoryService.fulfillHandoverRequest(id, items, voucherData);
        
        // The type is set to HANDOVER inside fulfillHandoverRequest (need to update that service method too)
        
        // Generate the voucher doc
        const buffer = await InventoryExportService.generateBulkDispatchVoucher(result.updatedItems, {
            ...voucherData,
            voucherCode: result.voucherCode
        });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename=Handover-${result.voucherCode}.docx`);
        
        return res.send(buffer);
    } catch (error: any) {
        console.error('Fulfill handover error:', error);
        res.status(400).json({ message: error.message || 'Error fulfilling handover request' });
    }
};

export const getHandoverHistory = async (req: Request, res: Response) => {
    try {
        const result = await InventoryService.getHandoverHistory(req.query);
        res.json(result);
    } catch (error) {
        console.error('Handover history error:', error);
        res.status(500).json({ message: 'Error fetching handover history' });
    }
};

export const exportWord = async (req: AuthRequest, res: Response) => {
    try {
        const type = (req.query.type as 'in_stock' | 'dispatched') || 'in_stock';
        const data = await InventoryService.getAllItemsForExport(type);
        
        const buffer = await InventoryExportService.generateReport(data, type);
        
        const filename = type === 'in_stock' ? 'Store-Inventory-Report' : 'Inventory-Dispatch-Report';
        const date = new Date().toISOString().split('T')[0];

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename=${filename}-${date}.docx`);
        
        return res.send(buffer);
    } catch (error) {
        console.error('Inventory export error:', error);
        res.status(500).json({ message: 'Error generating Word report' });
    }
};

export const exportHandoverVoucher = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const handover = await InventoryService.getHandoverOrderById(id);
        
        if (!handover) return res.status(404).json({ message: 'Handover record not found' });

        // Map items back to the format the export service expects
        const mappedItems = handover.items.map((i: any) => ({
            brand: i.brand,
            model: i.model,
            quantityToMove: i.quantity
        }));

        const buffer = await InventoryExportService.generateBulkDispatchVoucher(mappedItems, {
            recipientName: handover.recipientName,
            departmentName: handover.department,
            unitName: handover.unit,
            voucherCode: handover.voucherCode
        });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename=Handover-${handover.voucherCode}.docx`);
        
        return res.send(buffer);
    } catch (error) {
        console.error('Historical handover export error:', error);
        res.status(500).json({ message: 'Error exporting historical voucher' });
    }
};

export const exportVoucher = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const order = await prisma.storeOrder.findUnique({
            where: { id },
            include: {
                items: { include: { category: true } }
            }
        });

        if (!order) return res.status(404).json({ message: 'Order not found' });
        
        const buffer = await InventoryExportService.generateVoucherReport(order);
        
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename=Voucher-${order.orderCode}.docx`);
        
        return res.send(buffer);
    } catch (error) {
        console.error('Voucher export error:', error);
        res.status(500).json({ message: 'Error generating voucher' });
    }
};

export const exportDispatchVoucher = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { recipientName, departmentName, unitName } = req.body;

        const order = await prisma.storeOrder.findUnique({
            where: { id },
            include: {
                items: { 
                    include: { category: true },
                    where: { remainingQuantity: { gt: 0 } }
                }
            }
        });

        if (!order) return res.status(404).json({ message: 'Order not found or no items remaining' });
        if (order.items.length === 0) return res.status(400).json({ message: 'No items remaining in this invoice to dispatch' });

        // Record the movement and create handover record
        const result = await prisma.$transaction(async (tx) => {
            const voucherCode = await generateDispatchCode();
            
            // Move ALL remaining items from this order
            for (const item of order.items) {
                await tx.storeItem.update({
                    where: { id: item.id },
                    data: { remainingQuantity: 0 }
                });
            }

            const dispatchOrder = await InventoryService.createHandoverOrder(tx, {
                voucherCode,
                recipientName: recipientName || "---",
                department: departmentName || "---",
                unit: unitName || "---",
                items: order.items.map(i => ({ ...i, quantityToMove: i.remainingQuantity })),
                type: 'HANDOVER'
            });

            return { voucherCode, dispatchOrder };
        });

        // Generate doc using the new voucher code
        const buffer = await InventoryExportService.generateBulkDispatchVoucher(
            order.items.map(i => ({ ...i, quantityToMove: i.remainingQuantity })), 
            {
                recipientName,
                departmentName,
                unitName,
                voucherCode: result.voucherCode
            }
        );
        
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename=DispatchVoucher-${result.voucherCode}.docx`);
        
        return res.send(buffer);
    } catch (error: any) {
        console.error('Dispatch Voucher export error:', error);
        res.status(500).json({ message: error.message || 'Error generating dispatch voucher' });
    }
};

export const createOrder = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?.canManageStore && req.user?.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Permission denied' });
        }

        const { items, notes, supplyDate, supplierName } = req.body;
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ message: 'Items array is required' });
        }

        const order = await InventoryService.createOrder({ items, notes, supplyDate, supplierName });
        res.status(201).json(order);
    } catch (error: any) {
        console.error('Create order error:', error);
        res.status(400).json({ message: error.message || 'Error creating store order' });
    }
};

export const manualMove = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?.canManageStore && req.user?.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Permission denied' });
        }
        const { itemId, quantity, handoverData } = req.body;
        const result = await InventoryService.manualMove(itemId, quantity, { ...handoverData, type: 'MOVE' });
        res.json(result);
    } catch (error: any) {
        console.error('Manual move error:', error);
        res.status(400).json({ message: error.message || 'Error processing manual move' });
    }
};

export const deleteOrder = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?.canManageStore && req.user?.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Permission denied' });
        }
        const { id } = req.params;
        await InventoryService.deleteOrder(id);
        res.json({ message: 'Order deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting order' });
    }
};

export const deleteItem = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?.canManageStore && req.user?.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Permission denied' });
        }
        const { id } = req.params;
        await InventoryService.deleteItem(id);
        res.json({ message: 'Item deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting item' });
    }
};
export const deleteHandover = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?.canManageStore && req.user?.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Permission denied' });
        }
        const { id } = req.params;
        await InventoryService.deleteHandover(id);
        res.json({ message: 'Handover deleted and stock restored' });
    } catch (error: any) {
        console.error('Delete handover error:', error);
        res.status(500).json({ message: error.message || 'Error deleting handover' });
    }
};
