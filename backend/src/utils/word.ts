import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const generateRequestFormWord = async (data: any) => {
    try {
        // Template path (using the TAGGED version we generated)
        const templatePath = path.resolve('C:/Users/ASUS/OneDrive/Desktop/IT-ASSEST/frontend/src/assets/IPH REQUEST RECEIPT FORM (TAGGED).docx');

        const content = fs.readFileSync(templatePath, 'binary');
        const zip = new PizZip(content);

        const doc = new Docxtemplater(zip, {
            paragraphLoop: true,
            linebreaks: true,
            nullGetter(part: any) {
                if (!part.module) {
                    return "";
                }
                if (part.module === "rawxml") {
                    return "";
                }
                return "";
            }
        });

        // Format data for template
        const formattedData: { [key: string]: any } = {
            requestNumber: data.requestNumber,
            receiveDate: data.receiveDate ? new Date(data.receiveDate).toLocaleDateString() : '',
            recipientName: data.recipientName,
            unit: data.unit,
            department: data.department,
            site: data.site,
        };

        // Generate per-row named tags for up to 12 items
        for (let i = 0; i < 12; i++) {
            const item = data.items && data.items[i] ? data.items[i] : null;
            const sn = i + 1;

            if (item && Object.keys(item).length > 0) {
                const getVal = (val: any) => {
                    if (val === undefined || val === null || val === 'undefined' || val === 'null' || val === '') return '';
                    return val;
                };

                formattedData[`item${sn}Description`] = getVal(item.itemDescription);
                formattedData[`item${sn}Unit`] = getVal(item.unit);
                formattedData[`item${sn}ReqQty`] = getVal(item.requestedQty);
                formattedData[`item${sn}RecvQty`] = getVal(item.receivedQty);

                let isAssetStr = '';
                if (item.isAsset !== undefined && item.isAsset !== null && item.isAsset !== 'undefined' && item.isAsset !== '') {
                    isAssetStr = (item.isAsset === true || item.isAsset === 'true' || item.isAsset === 'Yes') ? 'Yes' : 'No';
                }
                formattedData[`item${sn}IsAsset`] = isAssetStr;

                formattedData[`item${sn}Remarks`] = getVal(item.remarks);
            } else {
                // Completely empty row
                formattedData[`item${sn}Description`] = '';
                formattedData[`item${sn}Unit`] = '';
                formattedData[`item${sn}ReqQty`] = '';
                formattedData[`item${sn}RecvQty`] = '';
                formattedData[`item${sn}IsAsset`] = '';
                formattedData[`item${sn}Remarks`] = '';
            }
        }

        doc.render(formattedData);

        const buf = doc.getZip().generate({
            type: 'nodebuffer',
            compression: 'DEFLATE',
        });

        return buf;
    } catch (error: any) {
        function replaceErrors(key: any, value: any) {
            if (value instanceof Error) {
                return Object.getOwnPropertyNames(value).reduce(function (error: any, key) {
                    error[key] = (value as any)[key];
                    return error;
                }, {});
            }
            return value;
        }
        console.error("FULL ERROR LOG:", JSON.stringify({ error: error }, replaceErrors));

        if (error.properties && error.properties.errors instanceof Array) {
            const errorMessages = error.properties.errors.map(function (error: any) {
                return error.properties.explanation || error.message || JSON.stringify(error);
            }).join("\n");
            console.error("errorMessages", errorMessages);
        }
        throw error;
    }
};
