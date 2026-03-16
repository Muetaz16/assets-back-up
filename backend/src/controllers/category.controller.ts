import prisma from '../utils/prisma.js';

export const getCategories = async (req: any, res: any) => {
    try {
        const categories = await prisma.assetCategory.findMany({
            orderBy: { name: 'asc' },
        });
        res.json(categories);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching categories' });
    }
};

export const createCategory = async (req: any, res: any) => {
    try {
        const { name } = req.body;
        const category = await prisma.assetCategory.create({
            data: { name },
        });
        res.status(201).json(category);
    } catch (error) {
        res.status(400).json({ message: 'Error creating category' });
    }
};
