import QRCode from 'qrcode';

export const generateQRCodeDataURL = async (text: string): Promise<string> => {
    try {
        return await QRCode.toDataURL(text, {
            errorCorrectionLevel: 'H',
            margin: 1,
            color: {
                dark: '#1E293B', // Slate-800
                light: '#FFFFFF',
            },
        });
    } catch (err) {
        console.error('QR Code Generation Error:', err);
        throw new Error('Failed to generate QR code');
    }
};

export const generateQRCodeBuffer = async (text: string): Promise<Buffer> => {
    try {
        return await QRCode.toBuffer(text, {
            errorCorrectionLevel: 'H',
            margin: 1,
            color: {
                dark: '#1E293B',
                light: '#FFFFFF',
            },
        });
    } catch (err) {
        console.error('QR Code Buffer Generation Error:', err);
        throw new Error('Failed to generate QR code buffer');
    }
};
