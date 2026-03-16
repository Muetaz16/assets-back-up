import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, X } from 'lucide-react';

interface Option {
    id: string;
    label: string;
    subLabel?: string;
}

interface SearchableSelectProps {
    options: Option[];
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    label: string;
    disabled?: boolean;
    required?: boolean;
}

const SearchableSelect: React.FC<SearchableSelectProps> = ({
    options,
    value,
    onChange,
    placeholder,
    label,
    disabled = false,
    required = false
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const selectedOption = options.find(opt => opt.id === value);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredOptions = options.filter(opt =>
        opt.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (opt.subLabel && opt.subLabel.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const handleSelect = (optionId: string) => {
        onChange(optionId);
        setIsOpen(false);
        setSearchTerm('');
    };

    const toggleDropdown = () => {
        if (disabled) return;
        setIsOpen(!isOpen);
        if (!isOpen) {
            setSearchTerm('');
            setTimeout(() => inputRef.current?.focus(), 0);
        }
    };

    return (
        <div className="relative" ref={containerRef}>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            
            <div 
                onClick={toggleDropdown}
                className={`input flex items-center justify-between cursor-pointer min-h-[42px] transition-all ${
                    disabled ? 'opacity-60 cursor-not-allowed bg-slate-50' : 'hover:border-slate-400'
                } ${isOpen ? 'ring-2 ring-brand-500/20 border-brand-500' : ''}`}
            >
                <div className="truncate flex-1">
                    {selectedOption ? (
                        <div className="flex flex-col">
                            <span className="text-sm font-medium text-slate-900">{selectedOption.label}</span>
                            {selectedOption.subLabel && (
                                <span className="text-[10px] text-slate-500 leading-tight">{selectedOption.subLabel}</span>
                            )}
                        </div>
                    ) : (
                        <span className="text-slate-400 text-sm">{placeholder}</span>
                    )}
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </div>

            {isOpen && !disabled && (
                <div className="absolute z-[110] left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl animate-in fade-in slide-in-from-top-2 duration-200 overflow-hidden">
                    <div className="p-2 border-b border-slate-50 bg-slate-50/50">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400" />
                            <input
                                ref={inputRef}
                                type="text"
                                className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-md text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                                placeholder="Start typing to search..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                            />
                            {searchTerm && (
                                <button 
                                    onClick={(e) => { e.stopPropagation(); setSearchTerm(''); }}
                                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </div>
                    
                    <div className="max-h-60 overflow-y-auto custom-scrollbar">
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map((opt) => (
                                <div
                                    key={opt.id}
                                    className={`px-4 py-2.5 cursor-pointer flex flex-col hover:bg-brand-50 transition-colors ${
                                        value === opt.id ? 'bg-brand-50/50 border-l-2 border-brand-500' : ''
                                    }`}
                                    onClick={(e) => { e.stopPropagation(); handleSelect(opt.id); }}
                                >
                                    <span className="text-sm font-semibold text-slate-800">{opt.label}</span>
                                    {opt.subLabel && (
                                        <span className="text-xs text-slate-500">{opt.subLabel}</span>
                                    )}
                                </div>
                            ))
                        ) : (
                            <div className="p-8 text-center">
                                <Search className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                                <p className="text-sm text-slate-500 font-medium">No matches found</p>
                                <p className="text-xs text-slate-400">Try a different search term</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SearchableSelect;
