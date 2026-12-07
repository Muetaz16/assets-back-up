import PizZip from 'pizzip';
import fs from 'fs';

const templatePath = 'C:/Users/ASUS/OneDrive/Desktop/IT-ASSEST/frontend/src/assets/IPH REQUEST RECEIPT FORM.docx';
const content = fs.readFileSync(templatePath, 'binary');
const zip = new PizZip(content);
const docXml = zip.file('word/document.xml').asText();

// Extract all <w:t> contents to see labels
const wtRegex = /<w:t[^>]*>(.*?)<\/w:t>/g;
let match;
const wtContents = [];
while ((match = wtRegex.exec(docXml)) !== null) {
    wtContents.push(match[1]);
}

console.log('--- ALL <w:t> CONTENTS ---');
console.log(wtContents.join(' | '));

// Find cell indices by splitting by </w:tc>
const cells = docXml.split('</w:tc>');
console.log('\n--- CELL LIST ---');
cells.forEach((cell, i) => {
    const text = cell.replace(/<[^>]+>/g, ' ').trim();
    if (text) console.log(`[${i}] ${text.substring(0, 50)}`);
});
