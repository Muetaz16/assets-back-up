import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
import prisma from '../utils/prisma.js';
import ExcelJS from 'exceljs';

// Support for different ExcelJS import patterns in ESM
const Workbook = (ExcelJS as any).Workbook || (ExcelJS as any).default?.Workbook;

const applyProfessionalStyle = (worksheet: any) => {
    try {
        // Style header row
        const headerRow = worksheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        headerRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF1E293B' } // Slate-800
        };
        headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
        headerRow.height = 30;

        // Apply borders and alignment to all data cells
        worksheet.eachRow({ includeEmpty: true }, (row: any, rowNumber: number) => {
            row.eachCell({ includeEmpty: true }, (cell: any) => {
                cell.border = {
                    top: { style: 'thin' },
                    left: { style: 'thin' },
                    bottom: { style: 'thin' },
                    right: { style: 'thin' }
                };
                if (rowNumber > 1) {
                    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
                }
            });
        });
    } catch (err) {
        console.error('Style Application Error:', err);
    }
};

export const exportAssignments = async (req: AuthRequest, res: Response) => {
    try {
        const { startDate, endDate } = req.query;

        const where: any = {};
        if (startDate || endDate) {
            where.assignedDate = {};
            if (startDate) where.assignedDate.gte = new Date(startDate as string);
            if (endDate) {
                const end = new Date(endDate as string);
                end.setHours(23, 59, 59, 999);
                where.assignedDate.lte = end;
            }
        }

        const assignments = await prisma.assetAssignment.findMany({
            where,
            include: {
                asset: { include: { category: true } },
                employee: true,
            },
            orderBy: { assignedDate: 'desc' },
        });

        if (!Workbook) {
            throw new Error('ExcelJS Workbook constructor not found');
        }

        const workbook = new Workbook();
        const worksheet = workbook.addWorksheet('Assignments Report');

        worksheet.columns = [
            { header: '#', key: 'index', width: 5 },
            { header: 'Employee Name', key: 'employeeName', width: 25 },
            { header: 'Employee Code', key: 'employeeCode', width: 15 },
            { header: 'Department', key: 'department', width: 20 },
            { header: 'Asset Type', key: 'assetType', width: 15 },
            { header: 'Brand/Model', key: 'brandModel', width: 25 },
            { header: 'Serial Number', key: 'serialNumber', width: 20 },
            { header: 'Asset Code', key: 'assetCode', width: 15 },
            { header: 'Assignment Date', key: 'assignmentDate', width: 18 },
            { header: 'Status', key: 'status', width: 12 },
            { header: 'Return Date', key: 'returnDate', width: 18 },
        ];

        assignments.forEach((a, index) => {
            worksheet.addRow({
                index: index + 1,
                employeeName: a.employee?.fullName || '-',
                employeeCode: a.employee?.employeeCode || '-',
                department: a.employee?.department || '-',
                assetType: a.asset?.category?.name || '-',
                brandModel: `${a.asset?.brand || ''} ${a.asset?.model || ''}`.trim() || '-',
                serialNumber: a.asset?.serialNumber || '-',
                assetCode: a.asset?.assetCode || '-',
                assignmentDate: a.assignedDate ? new Date(a.assignedDate).toLocaleDateString() : '-',
                status: a.returnDate ? 'Returned' : 'Active',
                returnDate: a.returnDate ? new Date(a.returnDate).toLocaleDateString() : '-',
            });
        });

        applyProfessionalStyle(worksheet);

        const buffer = await workbook.xlsx.writeBuffer();

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename=IT-Asset-Report-${new Date().toISOString().split('T')[0]}.xlsx`);

        return res.send(buffer);
    } catch (error) {
        console.error('Export Error:', error);
        res.status(500).json({ message: 'Error generating report' });
    }
};

export const exportAssets = async (req: AuthRequest, res: Response) => {
    try {
        console.log('Fetching assets for export...');
        const assets = await prisma.asset.findMany({
            include: { category: true },
            orderBy: { createdAt: 'desc' },
        });
        console.log(`Found ${assets.length} assets.`);

        if (!Workbook) {
            throw new Error('ExcelJS Workbook constructor not found');
        }

        const workbook = new Workbook();
        const worksheet = workbook.addWorksheet('Asset Inventory');

        worksheet.columns = [
            { header: '#', key: 'index', width: 5 },
            { header: 'Asset Code', key: 'assetCode', width: 18 },
            { header: 'Category', key: 'category', width: 15 },
            { header: 'Brand', key: 'brand', width: 15 },
            { header: 'Model', key: 'model', width: 20 },
            { header: 'Specs', key: 'specs', width: 40 },
            { header: 'Serial Number', key: 'serialNumber', width: 22 },
            { header: 'MAC Address', key: 'macAddress', width: 20 },
            { header: 'Status', key: 'status', width: 14 },
            { header: 'Purchase Date', key: 'purchaseDate', width: 15 },
            { header: 'Warranty Expiry', key: 'warrantyExpiry', width: 16 },
        ];

        assets.forEach((a, index) => {
            worksheet.addRow({
                index: index + 1,
                assetCode: a.assetCode || '-',
                category: a.category?.name || '-',
                brand: a.brand || '-',
                model: a.model || '-',
                specs: (a as any).specs || '',
                serialNumber: a.serialNumber || '-',
                macAddress: (a as any).macAddress || '',
                status: a.status ? a.status.replace('_', ' ') : 'UNKNOWN',
                purchaseDate: a.purchaseDate ? new Date(a.purchaseDate).toLocaleDateString() : '-',
                warrantyExpiry: a.warrantyExpiry ? new Date(a.warrantyExpiry).toLocaleDateString() : '-',
            });
        });

        console.log('Applying professional style...');
        applyProfessionalStyle(worksheet);

        console.log('Generating Excel buffer...');
        const buffer = await workbook.xlsx.writeBuffer();

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename=Asset-Inventory-${new Date().toISOString().split('T')[0]}.xlsx`);

        console.log('Sending buffer to client.');
        return res.send(buffer);
    } catch (error) {
        console.error('Asset Export Error:', error);
        res.status(500).json({ message: 'Error generating asset export' });
    }
};
