import React from 'react';
import { cn } from '../../utils';
import { Search, X } from 'lucide-react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    onClear?: () => void;
    error?: string;
}

export const Input: React.FC<InputProps> = ({
    leftIcon,
    rightIcon,
    onClear,
    error,
    className,
    value,
    ...props
}) => {
    return (
        <div className="relative">
            <div className="relative group">
                {leftIcon && (
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors duration-200">
                        {leftIcon}
                    </div>
                )}
                <input
                    className={cn(
                        'w-full bg-white/[0.04] rounded-xl px-4 py-2.5',
                        'border border-white/[0.08]',
                        'text-slate-200 placeholder-slate-600 text-sm',
                        'focus:outline-none focus:bg-white/[0.06]',
                        'focus:border-indigo-500/40 focus:shadow-[0_0_0_3px_rgba(99,102,241,0.1)]',
                        'transition-all duration-200',
                        leftIcon ? 'pl-11' : '',
                        (rightIcon || onClear) ? 'pr-10' : '',
                        error ? 'border-red-500/50 focus:border-red-500/60 focus:shadow-[0_0_0_3px_rgba(239,68,68,0.1)]' : '',
                        className
                    )}
                    value={value}
                    {...props}
                />
                {onClear && value && (
                    <button
                        type="button"
                        onClick={onClear}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors p-0.5 rounded-md hover:bg-white/[0.06]"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                )}
                {rightIcon && !onClear && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">
                        {rightIcon}
                    </div>
                )}
            </div>
            {error && (
                <p className="mt-1.5 text-xs text-red-400">{error}</p>
            )}
        </div>
    );
};

interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    onClear?: () => void;
}

export const SearchInput: React.FC<SearchInputProps> = ({ onClear, ...props }) => {
    return (
        <Input
            leftIcon={<Search className="w-4 h-4" />}
            onClear={onClear}
            {...props}
        />
    );
};
