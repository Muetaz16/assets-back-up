export interface CodeSegmentArgs {
    groupCode?: string;
    officeCode?: string;
    deptCode?: string;
    unitCode?: string;
    typeCode: string;
    serial: number;
    revision: number;
}

export const generateDocumentCode = (args: CodeSegmentArgs): string => {
    const { groupCode, officeCode, deptCode, unitCode, typeCode, serial, revision } = args;
    
    // Base Prefix
    const segments: string[] = ['IPH'];

    // Group Segment (Optional)
    if (groupCode && groupCode.trim()) {
        segments.push(groupCode.toUpperCase());
    }

    // Office Segment (Optional)
    if (officeCode && officeCode.trim()) {
        segments.push(officeCode.toUpperCase());
    }

    // Department Segment (Optional)
    if (deptCode && deptCode.trim()) {
        segments.push(deptCode.toUpperCase());
    }

    // Unit Segment (Optional)
    if (unitCode && unitCode.trim()) {
        segments.push(unitCode.toUpperCase());
    }

    // Document Type Segment (Always present)
    segments.push(typeCode.toUpperCase());

    // Serial Number (3 digits, e.g., 001)
    segments.push(serial.toString().padStart(3, '0'));

    // Revision (R + 2 digits, e.g., R00)
    segments.push(`R${revision.toString().padStart(2, '0')}`);

    return segments.join('-');
};
