import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import ossdLogo from '../assets/1.png';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();
    const { t } = useTranslation();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const { data } = await api.post('/auth/login', { email, password });
            login(data.token, data.user);
            toast.success(t('login.success'));
            navigate('/');
        } catch (error: any) {
            toast.error(error.response?.data?.message || t('login.error'));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                <div className="text-center mb-10">
                    <div className="inline-flex w-24 h-24 bg-white rounded-[2.5rem] shadow-xl mb-6 overflow-hidden items-center justify-center p-4 border border-slate-100">
                        <img src={ossdLogo} alt="OSSD Logo" className="w-full h-full object-contain" />
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">{t('login.title')}</h1>
                </div>

                <div className="bg-white rounded-[2.5rem] p-10 shadow-2xl shadow-slate-200/50 border border-slate-100">
                    <form onSubmit={handleSubmit} className="space-y-8">
                        <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5 ml-1">{t('login.email_label')}</label>
                            <div className="relative group">
                                <input
                                    type="email"
                                    required
                                    className="input px-5 py-4"
                                    placeholder={t('login.email_placeholder')}
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5 ml-1">{t('login.password_label')}</label>
                            <div className="relative group">
                                <input
                                    type="password"
                                    required
                                    className="input px-5 py-4"
                                    placeholder={t('login.password_placeholder')}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>
                        </div>

                        <button
                            disabled={isLoading}
                            type="submit"
                            className="w-full py-5 bg-indigo-600 hover:bg-black text-white font-black rounded-3xl transition-all shadow-xl shadow-indigo-900/10 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center"
                        >
                            {isLoading ? <Loader2 className="w-6 h-6 animate-spin text-white" /> : t('login.sign_in')}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;
