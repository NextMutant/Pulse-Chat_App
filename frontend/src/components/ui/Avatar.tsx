import React from 'react';
import { cn, getInitials } from '../../utils';

interface AvatarProps {
    src?: string;
    name: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    isOnline?: boolean;
    showStatus?: boolean;
    className?: string;
}

const sizeClasses = {
    sm: 'w-8 h-8 text-[10px]',
    md: 'w-10 h-10 text-xs',
    lg: 'w-12 h-12 text-sm',
    xl: 'w-16 h-16 text-base',
};

const statusSizeClasses = {
    sm: 'w-2 h-2 border-[1.5px]',
    md: 'w-2.5 h-2.5 border-2',
    lg: 'w-3 h-3 border-2',
    xl: 'w-3.5 h-3.5 border-[2.5px]',
};

export const Avatar: React.FC<AvatarProps> = ({
    src,
    name,
    size = 'md',
    isOnline = false,
    showStatus = false,
    className,
}) => {
    const [imgError, setImgError] = React.useState(false);

    return (
        <div className={cn('relative inline-flex shrink-0 group/avatar', className)}>
            {src && !imgError ? (
                <img
                    src={src}
                    alt={name}
                    className={cn(
                        'rounded-full object-cover',
                        'ring-2 ring-indigo-500/20 group-hover/avatar:ring-indigo-500/40',
                        'transition-all duration-300',
                        sizeClasses[size]
                    )}
                    onError={() => setImgError(true)}
                />
            ) : (
                <div
                    className={cn(
                        'rounded-full flex items-center justify-center font-semibold',
                        'bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-500 text-white',
                        'ring-2 ring-indigo-500/20',
                        sizeClasses[size]
                    )}
                >
                    {getInitials(name)}
                </div>
            )}

            {/* Online status indicator */}
            {showStatus && (
                <span className="absolute bottom-0 right-0">
                    <span
                        className={cn(
                            'block rounded-full',
                            'border-[#0c1021]',
                            isOnline ? 'bg-emerald-400' : 'bg-slate-500',
                            statusSizeClasses[size]
                        )}
                    />
                    {isOnline && (
                        <span
                            className={cn(
                                'absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75',
                            )}
                            style={{ animationDuration: '2s' }}
                        />
                    )}
                </span>
            )}
        </div>
    );
};
