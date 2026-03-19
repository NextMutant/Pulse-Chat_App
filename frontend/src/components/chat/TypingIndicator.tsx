import React from 'react';
import type { TypingUser } from '../../types';

interface TypingIndicatorProps {
    users: TypingUser[];
}

export const TypingIndicator: React.FC<TypingIndicatorProps> = ({ users }) => {
    if (users.length === 0) return null;

    const displayText = users.length === 1
        ? `${users[0].displayName} is typing`
        : users.length === 2
            ? `${users[0].displayName} and ${users[1].displayName} are typing`
            : `${users[0].displayName} and ${users.length - 1} others are typing`;

    return (
        <div className="flex items-center gap-2.5 py-1 animate-fade-in">
            <div className="flex gap-1 items-center bg-white/[0.05] border border-white/[0.06] rounded-full px-4 py-2.5">
                <div className="flex gap-[3px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce-dot stagger-1" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce-dot stagger-2" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce-dot stagger-3" />
                </div>
            </div>
            <span className="text-[11px] text-slate-600 font-medium">{displayText}</span>
        </div>
    );
};
