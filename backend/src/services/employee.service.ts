import prisma from '../utils/prisma.js';

export class EmployeeService {
    static async getAllEmployees(filters: any) {
        const { search, skip = 0, take = 10 } = filters;

        const where: any = {};
        if (search) {
            where.OR = [
                { fullName: { contains: search, mode: 'insensitive' } },
                { employeeCode: { contains: search, mode: 'insensitive' } },
                { department: { contains: search, mode: 'insensitive' } },
            ];
        }

        const [employees, total] = await Promise.all([
            prisma.employee.findMany({
                where,
                skip: Number(skip),
                take: Number(take),
                orderBy: { fullName: 'asc' },
            }),
            prisma.employee.count({ where }),
        ]);

        return { employees, total };
    }

    static async getEmployeeWithAssets(id: string) {
        return await prisma.employee.findUnique({
            where: { id },
            include: {
                assignments: {
                    where: { returnDate: null },
                    include: { asset: { include: { category: true } } },
                },
            },
        });
    }

    static async deleteEmployee(id: string) {
        return await prisma.employee.delete({
            where: { id },
        });
    }

    static async updateEmployee(id: string, data: any) {
        return await prisma.employee.update({
            where: { id },
            data
        });
    }

    static async createEmployee(data: any) {
        return await prisma.employee.create({ data });
    }
}
