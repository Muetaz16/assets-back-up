import { PrismaClient } from '@prisma/client';
import { 
    Document, 
    Packer, 
    Paragraph, 
    TextRun, 
    Table, 
    TableRow, 
    TableCell, 
    WidthType, 
    BorderStyle, 
    AlignmentType 
} from 'docx';

const prisma = new PrismaClient();

export class VehicleService {
    static async getAllVehicles() {
        return await prisma.vehicle.findMany({
            include: {
                maintenanceLogs: {
                    orderBy: { serviceDate: 'desc' },
                    take: 1
                }
            },
            orderBy: { plateNumber: 'asc' }
        });
    }

    static async getVehicleById(id: string) {
        return await prisma.vehicle.findUnique({
            where: { id },
            include: {
                maintenanceLogs: {
                    orderBy: { serviceDate: 'desc' }
                }
            }
        });
    }

    static async createVehicle(data: any) {
        return await prisma.vehicle.create({
            data: {
                makeModel: data.makeModel,
                plateNumber: data.plateNumber,
                chassisNumber: data.chassisNumber,
                currentDriver: data.currentDriver,
                costCenter: data.costCenter,
                defaultSupplier: data.defaultSupplier,
                currentOdometer: Number(data.currentOdometer) || Number(data.lastServiceKM) || 0,
                lastServiceKM: Number(data.lastServiceKM) || 0,
                lastServiceDate: data.lastServiceDate ? new Date(data.lastServiceDate) : null,
                maintenanceIntervalKM: Number(data.maintenanceIntervalKM) || 4000,
                maintenanceIntervalDays: Number(data.maintenanceIntervalDays) || 60
            }
        });
    }

    static async logMaintenance(vehicleId: string, data: any) {
        return await prisma.$transaction(async (tx) => {
            const log = await tx.maintenanceLog.create({
                data: {
                    vehicleId,
                    description: data.description,
                    odometerReading: Number(data.odometerReading),
                    supplier: data.supplier,
                    costCenter: data.costCenter,
                    cost: data.cost ? Number(data.cost) : null,
                    serviceDate: data.serviceDate ? new Date(data.serviceDate) : new Date()
                }
            });

            await tx.vehicle.update({
                where: { id: vehicleId },
                data: {
                    currentOdometer: Number(data.odometerReading),
                    lastServiceKM: Number(data.odometerReading),
                    lastServiceDate: data.serviceDate ? new Date(data.serviceDate) : new Date()
                }
            });

            return log;
        });
    }

    static async updateVehicle(id: string, data: any) {
        return await prisma.vehicle.update({
            where: { id },
            data: {
                makeModel: data.makeModel,
                plateNumber: data.plateNumber,
                chassisNumber: data.chassisNumber,
                currentDriver: data.currentDriver,
                costCenter: data.costCenter,
                defaultSupplier: data.defaultSupplier,
                currentOdometer: data.currentOdometer !== undefined ? Number(data.currentOdometer) : undefined,
                lastServiceKM: data.lastServiceKM !== undefined ? Number(data.lastServiceKM) : undefined,
                lastServiceDate: data.lastServiceDate ? new Date(data.lastServiceDate) : undefined,
                maintenanceIntervalKM: data.maintenanceIntervalKM !== undefined ? Number(data.maintenanceIntervalKM) : undefined,
                maintenanceIntervalDays: data.maintenanceIntervalDays !== undefined ? Number(data.maintenanceIntervalDays) : undefined
            }
        });
    }

    static async deleteVehicle(id: string) {
        return await prisma.vehicle.delete({
            where: { id }
        });
    }

    static async generateMaintenanceVoucher(logId: string) {
        const log = await prisma.maintenanceLog.findUnique({
            where: { id: logId },
            include: { Vehicle: true }
        });

        if (!log) throw new Error('Log not found');
        return await VehicleExportLogic.generateMaintenanceDoc(log);
    }

    static async generateAllVehiclesReport() {
        const vehicles = await prisma.vehicle.findMany({
            include: { maintenanceLogs: { orderBy: { serviceDate: 'desc' }, take: 1 } },
            orderBy: { plateNumber: 'asc' }
        });
        return await VehicleExportLogic.generateFleetReport(vehicles);
    }

    static async generateVehicleHistoryReport(vehicleId: string) {
        const vehicle = await prisma.vehicle.findUnique({
            where: { id: vehicleId },
            include: { maintenanceLogs: { orderBy: { serviceDate: 'desc' } } }
        });
        if (!vehicle) throw new Error('Vehicle not found');
        return await VehicleExportLogic.generateHistoryReport(vehicle);
    }
}

class VehicleExportLogic {
    static async generateMaintenanceDoc(log: any) {
        const doc = new Document({
            sections: [{
                children: [
                    new Paragraph({
                        children: [
                            new TextRun({ text: "بيان الصيانة", bold: true, size: 32 }),
                        ],
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 400 }
                    }),
                    new Table({
                        width: { size: 100, type: WidthType.PERCENTAGE },
                        rows: [
                            this.createRow("نوع المركبة / Vehicle Type", log.Vehicle.makeModel, "بيان الصيانة / Maintenance", log.description),
                            this.createRow("رقم اللوحة / Plate No", log.Vehicle.plateNumber, "", ""),
                            this.createRow("رقم الهيكل / Chassis No", log.Vehicle.chassisNumber, "", ""),
                            this.createRow("السائق / Driver", log.Vehicle.currentDriver || "---", "", ""),
                            this.createRow("مركز التكلفة / Cost Center", log.costCenter || "---", "التكلفة / Cost", log.cost ? `${log.cost.toLocaleString()}` : "---"),
                            this.createRow("المورد / Supplier", log.supplier || "---", "", ""),
                            this.createRow("العدد الحالي / Odometer", `${log.odometerReading} KM`, "", ""),
                            this.createRow("التاريخ / Date", new Date(log.serviceDate).toLocaleDateString(), "", ""),
                        ],
                        borders: {
                            top: { style: BorderStyle.SINGLE, size: 1 },
                            bottom: { style: BorderStyle.SINGLE, size: 1 },
                            left: { style: BorderStyle.SINGLE, size: 1 },
                            right: { style: BorderStyle.SINGLE, size: 1 },
                            insideHorizontal: { style: BorderStyle.SINGLE, size: 1 },
                            insideVertical: { style: BorderStyle.SINGLE, size: 1 },
                        }
                    })
                ]
            }]
        });

        return await Packer.toBuffer(doc);
    }

    private static createRow(label1: string, val1: string, label2: string, val2: string) {
        return new TableRow({
            children: [
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: String(val2 || ""), bold: true })], alignment: AlignmentType.CENTER })], width: { size: 40, type: WidthType.PERCENTAGE } }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: label2 })], alignment: AlignmentType.CENTER })], width: { size: 20, type: WidthType.PERCENTAGE } }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: String(val1 || ""), bold: true })], alignment: AlignmentType.CENTER })], width: { size: 20, type: WidthType.PERCENTAGE } }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: label1 })], alignment: AlignmentType.CENTER })], width: { size: 20, type: WidthType.PERCENTAGE } }),
            ]
        });
    }

    static async generateFleetReport(vehicles: any[]) {
        const rows = [
            new TableRow({
                children: [
                    this.createHeaderCell("الحالة / Status"),
                    this.createHeaderCell("آخر قراءة / Last KM"),
                    this.createHeaderCell("السائق / Driver"),
                    this.createHeaderCell("رقم اللوحة / Plate No"),
                    this.createHeaderCell("النوع / Model"),
                ]
            }),
            ...vehicles.map(v => new TableRow({
                children: [
                    this.createCenterCell(this.getHealthStatus(v)),
                    this.createCenterCell(`${v.lastServiceKM} KM`),
                    this.createCenterCell(v.currentDriver || "---"),
                    this.createCenterCell(v.plateNumber),
                    this.createCenterCell(v.makeModel),
                ]
            }))
        ];

        const doc = new Document({
            sections: [{
                children: [
                    new Paragraph({
                        children: [new TextRun({ text: "Fleet Maintenance Overview / تقرير حالة المركبات", bold: true, size: 28 })],
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 400 }
                    }),
                    new Table({
                        width: { size: 100, type: WidthType.PERCENTAGE },
                        rows: rows,
                        borders: {
                            top: { style: BorderStyle.SINGLE, size: 1 },
                            bottom: { style: BorderStyle.SINGLE, size: 1 },
                            left: { style: BorderStyle.SINGLE, size: 1 },
                            right: { style: BorderStyle.SINGLE, size: 1 },
                            insideHorizontal: { style: BorderStyle.SINGLE, size: 1 },
                            insideVertical: { style: BorderStyle.SINGLE, size: 1 },
                        }
                    })
                ]
            }]
        });

        return await Packer.toBuffer(doc);
    }

    static async generateHistoryReport(vehicle: any) {
        const rows = [
            new TableRow({
                children: [
                    this.createHeaderCell("التكلفة / Cost"),
                    this.createHeaderCell("مركز التكلفة / Cost Center"),
                    this.createHeaderCell("المورد / Supplier"),
                    this.createHeaderCell("العداد / Odometer"),
                    this.createHeaderCell("بيان الصيانة / Service Description"),
                    this.createHeaderCell("التاريخ / Date"),
                ]
            }),
            ...vehicle.maintenanceLogs.map((log: any) => new TableRow({
                children: [
                    this.createCenterCell(log.cost ? `${log.cost.toLocaleString()}` : "---"),
                    this.createCenterCell(log.costCenter || "---"),
                    this.createCenterCell(log.supplier || "---"),
                    this.createCenterCell(`${log.odometerReading} KM`),
                    this.createCenterCell(log.description || ""),
                    this.createCenterCell(new Date(log.serviceDate).toLocaleDateString()),
                ]
            }))
        ];

        // Calculate total cost
        const totalCost = vehicle.maintenanceLogs.reduce((sum: number, log: any) => sum + (Number(log.cost) || 0), 0);
        rows.push(new TableRow({
            children: [
                this.createCenterCell(totalCost.toLocaleString(), true),
                this.createCenterCell("Total Cost / إجمالي التكلفة", true),
                new TableCell({ children: [], columnSpan: 4 })
            ]
        }));

        const doc = new Document({
            sections: [{
                children: [
                    new Paragraph({
                        children: [new TextRun({ text: `Maintenance History: ${vehicle.makeModel} (${vehicle.plateNumber})`, bold: true, size: 28 })],
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 200 }
                    }),
                    new Paragraph({
                        children: [new TextRun({ text: `سجل صيانة المركبة: ${vehicle.makeModel} (${vehicle.plateNumber})`, bold: true, size: 24 })],
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 400 }
                    }),
                    new Table({
                        width: { size: 100, type: WidthType.PERCENTAGE },
                        rows: rows,
                        borders: {
                            top: { style: BorderStyle.SINGLE, size: 1 },
                            bottom: { style: BorderStyle.SINGLE, size: 1 },
                            left: { style: BorderStyle.SINGLE, size: 1 },
                            right: { style: BorderStyle.SINGLE, size: 1 },
                            insideHorizontal: { style: BorderStyle.SINGLE, size: 1 },
                            insideVertical: { style: BorderStyle.SINGLE, size: 1 },
                        }
                    })
                ]
            }]
        });

        return await Packer.toBuffer(doc);
    }

    private static createHeaderCell(text: string) {
        return new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text, bold: true, color: "FFFFFF" })], alignment: AlignmentType.CENTER })],
            shading: { fill: "1E293B" }
        });
    }

    private static createCenterCell(text: string, bold: boolean = false) {
        return new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text: String(text || ""), bold })], alignment: AlignmentType.CENTER })]
        });
    }

    private static getHealthStatus(v: any) {
        if (!v.lastServiceDate) return "Needs Service";
        const diff = (new Date().getTime() - new Date(v.lastServiceDate).getTime()) / (1000 * 3600 * 24);
        if (diff >= (v.maintenanceIntervalDays || 60)) return "Overdue";
        return "Good";
    }
}
