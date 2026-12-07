import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

export interface AuthRequest extends Request {
    user?: {
        id: string;
        role: string;
        groupId?: string | null;
        departmentId?: string | null;
        unitId?: string | null;
        department?: string | null;
        unit?: string | null;
        canViewArchive?: boolean;
        canManageArchive?: boolean;
        canEditArchive?: boolean;
        canViewStore?: boolean;
        canManageStore?: boolean;
        canManageUsers?: boolean;
        canViewAssets?: boolean;
        canEditAssets?: boolean;
        canViewEmployees?: boolean;
        canEditEmployees?: boolean;
        canViewAssignments?: boolean;
        canEditAssignments?: boolean;
        canViewReports?: boolean;
        canViewVehicles?: boolean;
        canEditVehicles?: boolean;
        canManageOrganization?: boolean;
    };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    // Allow token from header or query string (for window.open calls)
    const token = (authHeader && authHeader.split(' ')[1]) || (req.query.token as string);

    if (!token) {
        return res.status(401).json({ message: 'Authentication token required' });
    }

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
        try {
            if (err) {
                return res.status(403).json({ message: 'Invalid or expired token' });
            }
            req.user = user;
            next();
        } catch (error) {
            console.error('AUTHENTICATION MIDDLEWARE CRASH:', error);
            res.status(500).json({ message: 'Authentication internal error' });
        }
    });
};

export const authorizePermission = (roles: string[], permission?: string | string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
        
        const isSuperAdmin = req.user.role === 'SUPER_ADMIN';
        const hasRole = roles.includes(req.user.role);
        
        let hasPermission = false;
        if (permission) {
            if (Array.isArray(permission)) {
                hasPermission = permission.some(p => !!(req.user as any)[p]);
            } else {
                hasPermission = !!(req.user as any)[permission];
            }
        }

        if (isSuperAdmin || hasRole || hasPermission) {
            return next();
        }

        return res.status(403).json({ message: 'Access denied' });
    };
};

export const authorizeRole = (roles: string[]) => {
    return authorizePermission(roles);
};
