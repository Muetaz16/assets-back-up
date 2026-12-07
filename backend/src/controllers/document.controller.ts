// @ts-nocheck
import { Request, Response } from 'express';
import { DocumentService } from '../services/document.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Configure Multer for document storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = 'uploads/documents';
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    },
});

export const upload = multer({ 
    storage,
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.png', '.jpg', '.jpeg'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowedTypes.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only documents and images are allowed.'));
        }
    }
});

export const createDocument = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
        
        const document = await DocumentService.createDocument(req.body, req.user as any);
        res.status(201).json(document);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const uploadFile = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

        const fileUrl = `/uploads/documents/${req.file.filename}`;
        
        // Update document with file info
        const document = await DocumentService.getById(id);
        if (!document) return res.status(404).json({ message: 'Document not found' });

        // If old file exists, delete it (Cleanup logic)
        if (document.fileUrl) {
            const oldPath = path.join(process.cwd(), document.fileUrl);
            if (fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
        }

        const updated = await (DocumentService as any).updateDocument(id, { 
            fileName: req.file.originalname, 
            fileUrl 
        });

        res.json(updated);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

export const listDocuments = async (req: Request, res: Response) => {
    try {
        const result = await DocumentService.listDocuments(req.query as any);
        res.json(result);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

export const createRevision = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
        const { id } = req.params;
        const newDoc = await DocumentService.createRevision(id, req.user as any);
        res.status(201).json(newDoc);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const deleteDocument = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const document = await DocumentService.getById(id);
        if (document?.fileUrl) {
            const filePath = path.join(process.cwd(), document.fileUrl);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
        await DocumentService.deleteDocument(id);
        res.json({ message: 'Document deleted successfully' });
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

export const listDocumentTypes = async (req: Request, res: Response) => {
    try {
        const types = await (DocumentService as any).listDocumentTypes(); // I'll add this to service
        res.json(types);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};
