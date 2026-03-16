import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Package, Tag, Calendar, ShieldCheck, Box, User } from 'lucide-react';

const AssetDetailPublic = () => {
    const { id } = useParams();
    const [asset, setAsset] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchAsset = async () => {
            try {
                // Use absolute URL from env if possible, or just relative if on same domain
                const apiUrl = import.meta.env.VITE_API_URL || 'http://192.168.1.195:5000/api';
                const { data } = await axios.get(`${apiUrl}/assets/public/${id}`);
                setAsset(data);
            } catch (err: any) {
                setError(err.response?.data?.message || 'Asset not found');
            } finally {
                setLoading(false);
            }
        };
        fetchAsset();
    }, [id]);

    if (loading) return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
            <div className="animate-pulse flex flex-col items-center gap-4">
                <Box className="w-12 h-12 text-slate-200" />
                <p className="text-slate-400 font-medium">Loading asset details...</p>
            </div>
        </div>
    );

    if (error || !asset) return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
            <div className="bg-white p-8 rounded-3xl shadow-xl shadow-slate-200/50 max-w-sm w-full text-center space-y-4">
                <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Package className="w-8 h-8" />
                </div>
                <h1 className="text-xl font-bold text-slate-900">Asset Not Found</h1>
                <p className="text-slate-500 text-sm">{error || "The asset you're looking for doesn't exist or has been removed."}</p>
            </div>
        </div>
    );

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'IN_STOCK': return 'bg-green-500 text-white';
            case 'ASSIGNED': return 'bg-blue-500 text-white';
            case 'MAINTENANCE': return 'bg-orange-500 text-white';
            case 'RETIRED': return 'bg-red-500 text-white';
            default: return 'bg-slate-500 text-white';
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8 flex flex-col items-center">
            <div className="w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/60 overflow-hidden border border-white">
                {/* Header Section */}
                <div className="bg-slate-900 p-8 pt-12 pb-24 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-slate-800 rounded-full -mr-32 -mt-32 opacity-20 blur-3xl"></div>
                    <div className="relative z-10 flex flex-col items-center text-center">
                        <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-3xl flex items-center justify-center mb-6 border border-white/10">
                            <Package className="w-10 h-10 text-white" />
                        </div>
                        <h1 className="text-3xl font-black text-white tracking-tighter mb-2 italic">IT ASSET TRACKER</h1>
                        <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-lg ${getStatusColor(asset.status)}`}>
                            {asset.status.replace('_', ' ')}
                        </div>
                    </div>
                </div>

                {/* Content Section */}
                <div className="p-8 -mt-16 relative z-20">
                    <div className="bg-white rounded-3xl p-8 shadow-xl shadow-slate-900/5 space-y-8 border border-slate-50">
                        {/* Main ID */}
                        <div className="text-center space-y-1">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Digital Signature</p>
                            <h2 className="text-4xl font-black text-slate-900 tracking-tighter">{asset.assetCode}</h2>
                        </div>

                        {/* Details Grid */}
                        <div className="grid grid-cols-1 gap-6 pt-4">
                            <div className="flex items-center gap-5 p-4 rounded-2xl bg-slate-50 border border-slate-100 transition-all hover:border-slate-200">
                                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                    <Tag className="w-5 h-5 text-slate-400" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Manufacturer & Category</p>
                                    <p className="text-lg font-bold text-slate-900">{asset.brand} <span className="font-medium text-slate-500 text-base">/ {asset.category.name}</span></p>
                                </div>
                            </div>

                            <div className="flex items-center gap-5 p-4 rounded-2xl bg-slate-50 border border-slate-100 transition-all hover:border-slate-200">
                                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                    <Box className="w-5 h-5 text-slate-400" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Product Model</p>
                                    <p className="text-lg font-bold text-slate-900">{asset.model}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-5 p-4 rounded-2xl bg-slate-50 border border-slate-100 transition-all hover:border-slate-200">
                                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                    <ShieldCheck className="w-5 h-5 text-slate-400" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Serial Identification</p>
                                    <p className="text-lg font-bold text-slate-900 font-mono tracking-tight">{asset.serialNumber}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-5 p-4 rounded-2xl bg-slate-50 border border-slate-100 transition-all hover:border-slate-200">
                                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                    <Calendar className="w-5 h-5 text-slate-400" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Acquisition Date</p>
                                    <p className="text-lg font-bold text-slate-900">{new Date(asset.purchaseDate).toLocaleDateString()}</p>
                                </div>
                            </div>

                            {asset.status === 'ASSIGNED' && asset.assignments?.[0] && (
                                <div className="flex items-center gap-5 p-4 rounded-2xl bg-blue-50 border border-blue-100 transition-all hover:border-blue-200">
                                    <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                        <User className="w-5 h-5 text-blue-500" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Currently Assigned To</p>
                                        <p className="text-lg font-bold text-slate-900">{asset.assignments[0].employee.fullName}</p>
                                        <p className="text-[10px] font-medium text-slate-500 uppercase">{asset.assignments[0].employee.department}</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer Info */}
                        <div className="pt-6 border-t border-slate-100 flex flex-col items-center text-center">
                            <p className="text-[10px] font-medium text-slate-400 leading-relaxed uppercase tracking-tighter">
                                This information is verified and retrieved directly from the IPH IT Asset Management System.
                            </p>
                        </div>
                    </div>
                </div>
                
                <div className="p-8 text-center text-slate-300 text-[10px] font-black tracking-[0.3em] uppercase">
                    &copy; 2026 IPH IT Department
                </div>
            </div>
        </div>
    );
};

export default AssetDetailPublic;
