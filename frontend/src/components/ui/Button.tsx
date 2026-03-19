import React from 'react';
import { cn } from '../../utils';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    isLoading?: boolean;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
}

const variantClasses = {
    primary: [
        'bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 bg-[length:200%_100%]',
        'hover:bg-[position:100%_0] text-white',
        'shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40',
        'border border-indigo-500/20',
    ].join(' '),
    secondary: [
        'bg-white/[0.05] hover:bg-white/[0.1]',
        'text-slate-200 border border-white/10 hover:border-indigo-500/30',
    ].join(' '),
    ghost: [
        'bg-transparent hover:bg-white/[0.06]',
        'text-slate-300 hover:text-white',
    ].join(' '),
    danger: [
        'bg-red-500/10 hover:bg-red-500/20',
        'text-red-400 border border-red-500/20 hover:border-red-500/40',
    ].join(' '),
};

const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
};

export const Button: React.FC<ButtonProps> = ({
    children,
    variant = 'primary',
    size = 'md',
    isLoading = false,
    leftIcon,
    rightIcon,
    className,
    disabled,
    ...props
}) => {
    return (
        <button
            className={cn(
                'inline-flex items-center justify-center gap-2 font-medium rounded-xl',
                'transition-all duration-300 ease-out',
                'focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:ring-offset-2 focus:ring-offset-[#0c1021]',
                'disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none',
                'active:scale-[0.97]',
                variantClasses[variant],
                sizeClasses[size],
                className
            )}
            disabled={disabled || isLoading}
            {...props}
        >
            {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
            ) : leftIcon ? (
                leftIcon
            ) : null}
            {children}
            {rightIcon && !isLoading && rightIcon}
        </button>
    );
};
