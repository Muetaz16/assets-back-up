import PizZip from 'pizzip';
import fs from 'fs';

const templatePath = 'C:/Users/ASUS/OneDrive/Desktop/IT-ASSEST/frontend/src/assets/IPH REQUEST RECEIPT FORM.docx';
const outputPath = 'C:/Users/ASUS/OneDrive/Desktop/IT-ASSEST/frontend/src/assets/IPH REQUEST RECEIPT FORM (TAGGED).docx';

const content = fs.readFileSync(templatePath, 'binary');
const zip = new PizZip(content);
let docXml = zip.file('word/document.xml').asText();

const cells = docXml.split('</w:tc>');

// Design: Bold black font, size 20 (10pt), CENTERED
const dataTagXml = (tag: string) => `<w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Montserrat" w:hAnsi="Montserrat"/><w:b/><w:sz w:val="20"/></w:rPr><w:t>${tag}</w:t></w:r>`;

function tagExactCellCentered(index: number, tag: string) {
    if (index < 0 || index >= cells.length) return;
    let cell = cells[index];
    
    // Find the first <w:p> and insert properties + run
    const pStart = cell.indexOf('<w:p');
    const pClose = cell.lastIndexOf('</w:p>');
    
    if (pStart !== -1 && pClose !== -1) {
        const pOpenEnd = cell.indexOf('>', pStart);
        // We replace everything inside the paragraph with centered layout + data
        cells[index] = cell.substring(0, pOpenEnd + 1) + dataTagXml(tag) + cell.substring(pClose);
    }
}

// FINAL MAPPING provided by USER
tagExactCellCentered(13, '{receiveDate}');
tagExactCellCentered(16, '{requestNumber}');
tagExactCellCentered(22, '{unit}');
tagExactCellCentered(27, '{recipientName}');
tagExactCellCentered(36, '{site}');
tagExactCellCentered(41, '{department}');

// Item Table Tags (First 5 rows) - Centered as well
let itemRowsFound = 0;
const itemSnCells = [13, 16, 22, 27, 36, 41]; // Actually these are header cells

// Re-doing the item logic based on provided indices to be safe
for (let i = 0; i < cells.length; i++) {
    if (cells[i].includes('☐') && itemRowsFound < 5) {
        itemRowsFound++;
        const sn = itemRowsFound;
        const cbIdx = i;
        
        const centeredItemTag = (tag: string) => `<w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Montserrat" w:hAnsi="Montserrat"/><w:sz w:val="18"/></w:rPr><w:t>${tag}</w:t></w:r>`;
        
        const tagItemCell = (idx: number, t: string) => {
            const c = cells[idx];
            const pStart = c.indexOf('<w:p');
            const pClose = c.lastIndexOf('</w:p>');
            if (pStart !== -1 && pClose !== -1) {
                const pOpenEnd = c.indexOf('>', pStart);
                cells[idx] = c.substring(0, pOpenEnd + 1) + centeredItemTag(t) + c.substring(pClose);
            }
        };
        
        tagItemCell(cbIdx - 1, `{item${sn}Remarks}`);
        tagItemCell(cbIdx + 1, `{item${sn}RecvQty}`);
        tagItemCell(cbIdx + 2, `{item${sn}ReqQty}`);
        tagItemCell(cbIdx + 3, `{item${sn}Unit}`);
        tagItemCell(cbIdx + 4, `{item${sn}Description}`);
    }
}

docXml = cells.join('</w:tc>');
zip.file('word/document.xml', docXml);
const buffer = zip.generate({ type: 'nodebuffer' });
fs.writeFileSync(outputPath, buffer);
console.log(`\n✓ CENTERED template saved!`);
