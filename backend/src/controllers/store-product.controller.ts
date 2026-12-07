import { Request, Response } from 'express';
import prisma from '../utils/prisma.js';

export class StoreProductController {
    static async getAll(req: Request, res: Response) {
        try {
            const { categoryId } = req.query;
            const products = await prisma.storeProduct.findMany({
                where: {
                    categoryId: categoryId ? String(categoryId) : undefined
                },
                include: {
                    category: true,
                    storeItems: {
                        select: {
                            remainingQuantity: true
                        }
                    }
                },
                orderBy: [
                    { brand: 'asc' },
                    { name: 'asc' }
                ]
            });

            const productsWithStock = products.map(p => ({
                ...p,
                totalStock: p.storeItems.reduce((sum, item) => sum + item.remainingQuantity, 0)
            }));

            res.json(productsWithStock);
        } catch (error) {
            res.status(500).json({ message: 'Error fetching products' });
        }
    }

    static async create(req: Request, res: Response) {
        try {
            const { name, brand, categoryId, unitOfMeasure } = req.body;
            
            // Check if exists
            const existing = await prisma.storeProduct.findUnique({
                where: {
                    name_brand_categoryId: { name, brand, categoryId }
                }
            });

            if (existing) {
                return res.status(400).json({ message: 'Product already exists' });
            }

            const product = await prisma.storeProduct.create({
                data: { name, brand, categoryId, unitOfMeasure: unitOfMeasure || 'Unit' },
                include: { category: true }
            });
            res.json(product);
        } catch (error) {
            res.status(500).json({ message: 'Error creating product' });
        }
    }

    static async update(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { name, brand, categoryId, unitOfMeasure } = req.body;

            // Check if another exists with same unique constraints
            const existing = await prisma.storeProduct.findFirst({
                where: {
                    name,
                    brand: brand || '',
                    categoryId,
                    NOT: { id }
                }
            });

            if (existing) {
                return res.status(400).json({ message: 'Another product with this name and category already exists' });
            }

            const product = await prisma.storeProduct.update({
                where: { id },
                data: { 
                    name, 
                    brand: brand || '', 
                    categoryId, 
                    unitOfMeasure: unitOfMeasure || 'Unit' 
                },
                include: { category: true }
            });
            res.json(product);
        } catch (error) {
            res.status(500).json({ message: 'Error updating product' });
        }
    }

    static async delete(req: Request, res: Response) {
        try {
            const { id } = req.params;
            
            // 1. Clean up orphaned items (items without an order) for this product
            await prisma.storeItem.deleteMany({
                where: { 
                    productId: id,
                    storeOrderId: null 
                }
            });

            // 2. Check if still used in any active stock or dispatches
            // Note: Dispatch items reference storeItemId. If storeItem exists, it might be in a dispatch.
            const count = await prisma.storeItem.count({
                where: { productId: id }
            });

            if (count > 0) {
                return res.status(400).json({ 
                    message: 'Cannot delete product: It is still referenced by active invoices or dispatch records. Please delete those first.' 
                });
            }

            await prisma.storeProduct.delete({
                where: { id }
            });
            res.json({ message: 'Product deleted' });
        } catch (error) {
            res.status(500).json({ message: 'Error deleting product' });
        }
    }
}
