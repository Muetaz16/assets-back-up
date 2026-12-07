import { Bell } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { clsx } from 'clsx';

const Header = ({ title }: { title: string }) => {
    const { i18n } = useTranslation();

    return (
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-40">
            <h2 className="text-xl font-bold text-slate-800">{title}</h2>

            <div className="flex items-center gap-6">
                <button className="relative text-slate-500 hover:text-slate-800 transition-colors">
                    <Bell className="w-5 h-5" />
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                </button>

                <div className="flex items-center bg-slate-100 rounded-lg p-1">
                    <button
                        onClick={() => i18n.changeLanguage('en')}
                        className={clsx(
                            "px-3 py-1 text-xs font-bold rounded-md transition-all",
                            i18n.language === 'en' ? "bg-white text-brand-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                        )}
                    >
                        EN
                    </button>
                    <button
                        onClick={() => i18n.changeLanguage('ar')}
                        className={clsx(
                            "px-3 py-1 text-xs font-bold rounded-md transition-all",
                            i18n.language === 'ar' ? "bg-white text-brand-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                        )}
                    >
                        AR
                    </button>
                </div>
            </div>
        </header>
    );
};

export default Header;
