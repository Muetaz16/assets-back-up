import PizZip from 'pizzip';
import fs from 'fs';
import path from 'path';

/**
 * This script prepares '2.docx' (a copy of 1.docx) for dispatch vouchers.
 * It injects the new manual tags (Recipient, Dept, Unit) into the document XML.
 */

async function prepareTemplate() {
    const templatePath = path.join(process.cwd(), '../frontend/src/assets/2.docx');
    
    if (!fs.existsSync(templatePath)) {
        console.error('Error: 2.docx not found at ' + templatePath);
        return;
    }

    console.log('--- Preparing Dispatch Template (2.docx) ---');
    const content = fs.readFileSync(templatePath, 'binary');
    const zip = new PizZip(content);
    
    // 1. Repair main document XML
    const currentFile = zip.file("word/document.xml");
    if (!currentFile) {
        console.error('Error: word/document.xml not found in template');
        return;
    }
    let xml = currentFile.asText();

    // We want to add these tags at the top, likely after the header area or before the item table.
    // In 1.docx, 'orderCode' is near the top. We'll search for it and prepend our new tags.
    
    const newTagsXml = `
        <w:p>
            <w:pPr><w:jc w:val="right"/></w:pPr>
            <w:r>
                <w:rPr><w:rtl/><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/></w:rPr>
                <w:t>المستلم: {manualRecipient}</w:t>
            </w:r>
        </w:p>
        <w:p>
            <w:pPr><w:jc w:val="right"/></w:pPr>
            <w:r>
                <w:rPr><w:rtl/><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/></w:rPr>
                <w:t>القسم: {manualDept}</w:t>
            </w:r>
        </w:p>
        <w:p>
            <w:pPr><w:jc w:val="right"/></w:pPr>
            <w:r>
                <w:rPr><w:rtl/><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/></w:rPr>
                <w:t>الوحدة: {manualUnit}</w:t>
            </w:r>
        </w:p>
    `;

    // Try to find the first paragraph or a known anchor
    if (xml.includes('{orderCode}')) {
        console.log('Found orderCode anchor, injecting tags above it...');
        xml = xml.replace('<w:p', newTagsXml + '<w:p'); 
    } else {
        console.log('orderCode anchor not found, appending to body start...');
        xml = xml.replace('<w:body>', '<w:body>' + newTagsXml);
    }

    zip.file("word/document.xml", xml);

    // 2. Save back
    const buffer = zip.generate({ type: 'nodebuffer' });
    fs.writeFileSync(templatePath, buffer);
    console.log('Success: 2.docx updated with manual tags at ' + templatePath);
}

prepareTemplate();
