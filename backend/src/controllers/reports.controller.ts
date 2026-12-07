import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
import prisma from '../utils/prisma.js';
import ExcelJS from 'exceljs';
import { catchAsync } from '../utils/errorHandler.js';

// Support for different ExcelJS import patterns in ESM
const Workbook = (ExcelJS as any).Workbook || (ExcelJS as any).default?.Workbook;

const applyProfessionalStyle = (worksheet: any) => {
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
};

export const exportAssignments = catchAsync(async (req: AuthRequest, res: Response) => {
    const { startDate, endDate, search, employeeId, departmentId, officeId, lang } = req.query;
    const isAr = lang === 'ar';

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

    if (employeeId) {
        if (employeeId === 'all_employees') {
            where.employeeId = { not: null };
        } else {
            where.employeeId = employeeId as string;
        }
    }

    if (departmentId) {
        if (departmentId === 'all_departments') {
            where.OR = [
                { departmentId: { not: null } },
                { department: { not: '' } }
            ];
        } else {
            where.departmentId = departmentId as string;
        }
    }

    if (officeId) {
        where.officeId = officeId as string;
    }

    if (search) {
        where.OR = [
            { employee: { fullName: { contains: search as string, mode: 'insensitive' } } },
            { asset: { assetCode: { contains: search as string, mode: 'insensitive' } } },
            { asset: { brand: { contains: search as string, mode: 'insensitive' } } },
            { asset: { model: { contains: search as string, mode: 'insensitive' } } },
            { asset: { serialNumber: { contains: search as string, mode: 'insensitive' } } },
            { asset: { category: { name: { contains: search as string, mode: 'insensitive' } } } },
            { department: { contains: search as string, mode: 'insensitive' } },
            { unit: { contains: search as string, mode: 'insensitive' } },
        ];
    }

    const assignments = await prisma.assetAssignment.findMany({
        where,
        include: {
            asset: { include: { category: true } },
            employee: true,
            Department: true,
            Office: true,
            Group: true,
        },
        orderBy: { assignedDate: 'desc' },
    });

    if (!Workbook) {
        throw new Error('ExcelJS Workbook constructor not found');
    }

    const workbook = new Workbook();
    const worksheet = workbook.addWorksheet('Assignments Report');

    if (isAr) {
        worksheet.views = [{ rightToLeft: true }];
        worksheet.columns = [
            { header: '#', key: 'index', width: 5 },
            { header: 'اسم الموظف / الهدف', key: 'employeeName', width: 30 },
            { header: 'كود الموظف', key: 'employeeCode', width: 15 },
            { header: 'الموقع / القسم', key: 'department', width: 25 },
            { header: 'نوع الأصل', key: 'assetType', width: 15 },
            { header: 'وصف الاصل/الموديل', key: 'brandModel', width: 25 },
            { header: 'الرقم التسلسلي', key: 'serialNumber', width: 20 },
            { header: 'رقم الاصل', key: 'assetCode', width: 15 },
            { header: 'تاريخ التكليف', key: 'assignmentDate', width: 18 },
            { header: 'الموقع الفرعي', key: 'subLocation', width: 20 },
            { header: 'الحالة', key: 'status', width: 12 },
            { header: 'تاريخ الإرجاع', key: 'returnDate', width: 18 },
        ];
    } else {
        worksheet.columns = [
            { header: '#', key: 'index', width: 5 },
            { header: 'Employee Name / Target', key: 'employeeName', width: 30 },
            { header: 'Employee Code', key: 'employeeCode', width: 15 },
            { header: 'Location / Dept', key: 'department', width: 25 },
            { header: 'Asset Type', key: 'assetType', width: 15 },
            { header: 'Brand/Model', key: 'brandModel', width: 25 },
            { header: 'Serial Number', key: 'serialNumber', width: 20 },
            { header: 'Asset Code', key: 'assetCode', width: 15 },
            { header: 'Assignment Date', key: 'assignmentDate', width: 18 },
            { header: 'Sub Location', key: 'subLocation', width: 20 },
            { header: 'Status', key: 'status', width: 12 },
            { header: 'Return Date', key: 'returnDate', width: 18 },
        ];
    }

    assignments.forEach((a: any, index) => {
        const location = a.Department?.name || a.department || a.Office?.name || a.Group?.name || '-';
        const targetName = a.employee?.fullName || (a.employeeId ? '-' : (isAr ? 'تكليف مكتب/قسم' : 'OFFICE/DEPT ASSIGNMENT'));
        
        worksheet.addRow({
            index: index + 1,
            employeeName: targetName,
            employeeCode: a.employee?.employeeCode || '-',
            department: a.employee?.department || location,
            assetType: a.asset?.category?.name || '-',
            brandModel: `${a.asset?.brand || ''} ${a.asset?.model || ''}`.trim() || '-',
            serialNumber: a.asset?.serialNumber || '-',
            assetCode: a.asset?.assetCode || '-',
            assignmentDate: a.assignedDate ? new Date(a.assignedDate).toLocaleDateString('en-US') : '-',
            subLocation: a.subLocation || '-',
            status: a.returnDate ? (isAr ? 'مرتجع' : 'Returned') : (isAr ? 'نشط' : 'Active'),
            returnDate: a.returnDate ? new Date(a.returnDate).toLocaleDateString('en-US') : '-',
        });
    });

    applyProfessionalStyle(worksheet);

    const buffer = await workbook.xlsx.writeBuffer();

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=IT-Asset-Report-${new Date().toISOString().split('T')[0]}.xlsx`);

    return res.send(buffer);
});

export const exportAssets = catchAsync(async (req: AuthRequest, res: Response) => {
    const { search, status, department, officeId, companyId, categoryId, lang } = req.query;
    const isAr = lang === 'ar';

    const where: any = {};
    if (categoryId) where.categoryId = categoryId as string;
    if (status) where.status = status as any;
    if (companyId) where.companyId = companyId as string;
    
    if (department || officeId) {
        const assignmentConditions: any[] = [];
        
        if (department) {
            assignmentConditions.push({
                OR: [
                    { department: { equals: department as string, mode: 'insensitive' } },
                    { Department: { name: { equals: department as string, mode: 'insensitive' } } },
                    { employee: { department: { equals: department as string, mode: 'insensitive' } } }
                ]
            });
        }
        
        if (officeId) {
            assignmentConditions.push({
                OR: [
                    { officeId: officeId as string },
                    { employee: { officeId: officeId as string } }
                ]
            });
        }
        
        where.assignments = {
            some: {
                returnDate: null,
                AND: assignmentConditions
            }
        };
    }

    if (search) {
        where.OR = [
            { assetCode: { contains: search as string, mode: 'insensitive' } },
            { brand: { contains: search as string, mode: 'insensitive' } },
            { model: { contains: search as string, mode: 'insensitive' } },
            { serialNumber: { contains: search as string, mode: 'insensitive' } },
            { category: { name: { contains: search as string, mode: 'insensitive' } } },
            { assignments: { some: { returnDate: null, OR: [
                { employee: { fullName: { contains: search as string, mode: 'insensitive' } } },
                { department: { contains: search as string, mode: 'insensitive' } },
                { Department: { name: { contains: search as string, mode: 'insensitive' } } }
            ] } } },
        ];
    }

    const assets = await prisma.asset.findMany({
        where,
        include: { category: true },
        orderBy: { createdAt: 'desc' },
    });

    if (!Workbook) {
        throw new Error('ExcelJS Workbook constructor not found');
    }

    const workbook = new Workbook();
    const worksheet = workbook.addWorksheet('Asset Inventory');

    if (isAr) {
        worksheet.views = [{ rightToLeft: true }];
        worksheet.columns = [
            { header: '#', key: 'index', width: 5 },
            { header: 'رقم الاصل', key: 'assetCode', width: 18 },
            { header: 'الفئة', key: 'category', width: 15 },
            { header: 'وصف الاصل', key: 'brand', width: 15 },
            { header: 'الموديل', key: 'model', width: 20 },
            { header: 'المواصفات', key: 'specs', width: 40 },
            { header: 'الرقم التسلسلي', key: 'serialNumber', width: 22 },
            { header: 'عنوان MAC', key: 'macAddress', width: 20 },
            { header: 'الحالة', key: 'status', width: 14 },
            { header: 'تاريخ الشراء', key: 'purchaseDate', width: 15 },
            { header: 'انتهاء الضمان', key: 'warrantyExpiry', width: 16 },
        ];
    } else {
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
    }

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
            status: a.status ? (isAr ? t_status_ar(a.status) : a.status.replace('_', ' ')) : (isAr ? 'غير معروف' : 'UNKNOWN'),
            purchaseDate: a.purchaseDate ? new Date(a.purchaseDate).toLocaleDateString('en-US') : '-',
            warrantyExpiry: a.warrantyExpiry ? new Date(a.warrantyExpiry).toLocaleDateString('en-US') : '-',
        });
    });

    applyProfessionalStyle(worksheet);

    const buffer = await workbook.xlsx.writeBuffer();

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Asset-Inventory-${new Date().toISOString().split('T')[0]}.xlsx`);

    return res.send(buffer);
});

const t_status_ar = (status: string) => {
    switch (status) {
        case 'IN_STOCK': return 'في المخزن';
        case 'ASSIGNED': return 'اصل مستخدم';
        case 'MAINTENANCE': return 'صيانة';
        case 'RETIRED': return 'متقاعد';
        case 'SCRAPPED': return 'خردة';
        default: return status;
    }
};

export const getDepartmentSummary = catchAsync(async (req: AuthRequest, res: Response) => {
    const assignments = await prisma.assetAssignment.findMany({
        where: { 
            returnDate: null,
            employeeId: null 
        },
        include: {
            Department: true,
            Office: true,
            Group: true,
            asset: {
                include: { category: true }
            }
        }
    });

    const summary: Record<string, { department: string, totalAssets: number, categories: Record<string, number> }> = {};

    assignments.forEach(a => {
        const locationName = a.Department?.name || a.department || a.Office?.name || a.Group?.name || "Other";
        
        if (!locationName) return;
        
        const key = locationName.trim().toUpperCase();
        
        if (!summary[key]) {
            summary[key] = {
                department: locationName,
                totalAssets: 0,
                categories: {}
            };
        }

        summary[key].totalAssets += 1;
        const catName = (a.asset?.category?.name || 'Unknown').trim().toUpperCase();
        summary[key].categories[catName] = (summary[key].categories[catName] || 0) + 1;
    });

    return res.json(Object.values(summary).sort((a, b) => b.totalAssets - a.totalAssets));
});
