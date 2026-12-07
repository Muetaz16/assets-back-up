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
    AlignmentType,
    HeadingLevel,
    Header,
    Footer,
    PageNumber
} from 'docx';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import fs from 'fs/promises';
import path from 'path';

export class InventoryExportService {
    /**
     * Generates a comprehensive Word report for inventory levels or dispatches
     */
    static async generateReport(data: any[], type: 'in_stock' | 'dispatched') {
        const title = type === 'in_stock' ? 'Store Inventory Report (In Stock)' : 'Inventory Dispatch Report (Moved Items)';
        const arabicTitle = type === 'in_stock' ? 'تقرير التوريدات بالمخزن (في المخزن)' : 'تقرير المواد المسحوبة من المخزن';

        const doc = new Document({
            sections: [{
                properties: {},
                headers: {
                    default: new Header({
                        children: [
                            new Paragraph({
                                children: [
                                    new TextRun({ text: "IPH IT ASSET MANAGEMENT SYSTEM", bold: true, size: 24, color: "000000" }),
                                ],
                                alignment: AlignmentType.CENTER,
                            }),
                        ],
                    }),
                },
                footers: {
                    default: new Footer({
                        children: [
                            new Paragraph({
                                children: [
                                    new TextRun({ text: `Report Generated on: ${new Date().toLocaleDateString()} - Page ` }),
                                    new TextRun({ children: [PageNumber.CURRENT] }),
                                    new TextRun({ text: " of " }),
                                    new TextRun({ children: [PageNumber.TOTAL_PAGES] }),
                                ],
                                alignment: AlignmentType.CENTER,
                            }),
                        ],
                    }),
                },
                children: [
                    new Paragraph({ text: title, heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, spacing: { after: 200 } }),
                    new Paragraph({ text: arabicTitle, heading: HeadingLevel.HEADING_2, alignment: AlignmentType.CENTER, spacing: { after: 400 } }),
                    this.createTable(data),
                ],
            }],
        });

        return await Packer.toBuffer(doc);
    }

    private static createTable(items: any[]) {
        const headerRow = new TableRow({
            tableHeader: true,
            children: [
                this.createHeaderCell("م"),
                this.createHeaderCell("الفاتورة / التاريخ"),
                this.createHeaderCell("القسم / الفئة"),
                this.createHeaderCell("النوع"),
                this.createHeaderCell("الموديل"),
                this.createHeaderCell("الكمية"),
                this.createHeaderCell("الحالة"),
            ],
        });

        const formatDate = (date: Date | string | null) => {
            if (!date) return '---';
            const d = new Date(date);
            return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
        };

        const rows = items.map((item, index) => {
            const statusText = item.remainingQuantity === 0 
                ? "تم السحب بالكامل" 
                : `متبقي ${item.remainingQuantity} من ${item.quantity}`;
            
            return new TableRow({
                children: [
                    this.createCell((index + 1).toString()),
                    this.createCell(`${item.storeOrder?.orderCode || '---'}\n${formatDate(item.storeOrder?.supplyDate)}`),
                    this.createCell(item.category?.name || '---'),
                    this.createCell(item.brand || '---'),
                    this.createCell(item.model || '---'),
                    this.createCell(`${item.quantity}`),
                    this.createCell(statusText),
                ],
            });
        });

        return new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [headerRow, ...rows],
            borders: {
                top: { style: BorderStyle.SINGLE, size: 1 },
                bottom: { style: BorderStyle.SINGLE, size: 1 },
                left: { style: BorderStyle.SINGLE, size: 1 },
                right: { style: BorderStyle.SINGLE, size: 1 },
                insideHorizontal: { style: BorderStyle.SINGLE, size: 1 },
                insideVertical: { style: BorderStyle.SINGLE, size: 1 },
            },
        });
    }

    /**
     * Unified template-based voucher generation
     */
    static async generateVoucherFromTemplate(templateName: '1.docx' | '2.docx', orderData: any, manualData?: any) {
        try {
            const templatePath = path.join(process.cwd(), '../frontend/src/assets', templateName);
            const content = await fs.readFile(templatePath);
            const zip = new PizZip(content);

            const doc = new Docxtemplater(zip, {
                paragraphLoop: true,
                linebreaks: true,
                nullGetter: () => ""
            });

            const formatDate = (date: Date | string | null) => {
                if (!date) return '---';
                const d = new Date(date);
                return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
            };

            const formattedData: { [key: string]: any } = {
                orderCode: orderData.orderCode || manualData?.voucherCode || '---',
                supplyDate: formatDate(orderData.supplyDate) || new Date().toLocaleDateString(),
                "Supplier name": orderData.supplierName || "---",
                supplierName: orderData.supplierName || "---",
                manualRecipient: manualData?.recipientName || "---",
                manualDept: manualData?.departmentName || "---",
                manualUnit: manualData?.unitName || "---",
                Unit: manualData?.unitName || "---",
                unit: manualData?.unitName || "---",
            };

            // Map items for the 12-slot template layout
            const items = orderData.items || [];
            for (let i = 0; i < 12; i++) {
                const item = items[i] || null;
                const sn = i + 1;
                if (item) {
                    formattedData[`item${sn}No`] = sn;
                    formattedData[`item${sn}Description`] = `${(item.brand || '').trim()} ${item.model || ''}`.trim();
                    formattedData[`item${sn}Unit`] = item.unitOfMeasure || "وحدة";
                    formattedData[`item${sn}U`] = item.unitOfMeasure || "وحدة";
                    formattedData[`item${sn}Qty`] = item.quantityToMove || item.quantity || 0;
                    formattedData[`item${sn}Notes`] = item.notes || "";
                } else {
                    formattedData[`item${sn}No`] = "";
                    formattedData[`item${sn}Description`] = "";
                    formattedData[`item${sn}Unit`] = "";
                    formattedData[`item${sn}Qty`] = "";
                    formattedData[`item${sn}Notes`] = "";
                }
            }

            doc.render(formattedData);

            return doc.getZip().generate({
                type: 'nodebuffer',
                compression: 'DEFLATE',
            });
        } catch (error) {
            console.error('Template generation error:', error);
            throw error;
        }
    }

    // Legacy wrappers for compatibility
    static async generateVoucherReport(orderData: any) {
        return this.generateVoucherFromTemplate('1.docx', orderData);
    }

    static async generateVoucherReportV2(orderData: any, manualData: any) {
        return this.generateVoucherFromTemplate('2.docx', orderData, manualData);
    }

    static async generateBulkDispatchVoucher(items: any[], manualData: any) {
        return this.generateVoucherFromTemplate('2.docx', { items }, manualData);
    }

    private static createHeaderCell(text: string) {
        return new TableCell({
            children: [new Paragraph({ 
                children: [new TextRun({ text, bold: true, color: "FFFFFF", rightToLeft: true })],
                alignment: AlignmentType.RIGHT 
            })],
            shading: { fill: "1E293B" },
            verticalAlign: AlignmentType.CENTER,
        });
    }

    private static createCell(text: string) {
        return new TableCell({
            children: [new Paragraph({ 
                children: [new TextRun({ text, rightToLeft: true })],
                alignment: AlignmentType.RIGHT,
                spacing: { before: 100, after: 100 }
            })],
            verticalAlign: AlignmentType.CENTER,
        });
    }
}
