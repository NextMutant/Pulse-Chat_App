import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils';
import type { Reaction } from '../../types';

interface ReactionBarProps {
    messageId: string;
    reactions: Reaction[];
    onReact: (messageId: string, emoji: string) => void;
    isSent: boolean;
}

const QUICK_REACTIONS = ['👍', '❤️', '😂', '🔥', '😮', '👎'];

export const ReactionBar: React.FC<ReactionBarProps> = ({ messageId, reactions, onReact, isSent }) => {
    const { user } = useAuth();
    const [showPicker, setShowPicker] = useState(false);
    const pickerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
                setShowPicker(false);
            }
        };
        if (showPicker) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showPicker]);

    const hasUserReacted = (emoji: string) => {
        const reaction = reactions.find(r => r.emoji === emoji);
        return reaction?.users.includes(user?._id || '');
    };

    return (
        <div className="relative">
            {/* Reaction badges */}
            {reactions.length > 0 && (
                <div className={cn(
                    'flex flex-wrap gap-1 mt-1',
                    isSent ? 'justify-end' : 'justify-start'
                )}>
                    {reactions.map((reaction) => (
                        <button
                            key={reaction.emoji}
                            onClick={() => onReact(messageId, reaction.emoji)}
                            className={cn(
                                'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs transition-all',
                                'border hover:scale-105 active:scale-95',
                                hasUserReacted(reaction.emoji)
                                    ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                                    : 'bg-white/[0.04] border-white/[0.08] text-slate-400 hover:bg-white/[0.08]'
                            )}
                        >
                            <span>{reaction.emoji}</span>
                            <span className="font-medium">{reaction.users.length}</span>
                        </button>
                    ))}
                </div>
            )}

            {/* Quick react trigger */}
            <div className={cn(
                'absolute -top-8 opacity-0 group-hover:opacity-100 transition-all duration-200 z-20',
                isSent ? 'right-0' : 'left-0'
            )} ref={pickerRef}>
                {showPicker ? (
                    <div className="flex items-center gap-0.5 glass rounded-xl p-1 shadow-xl shadow-black/20 animate-scale-in">
                        {QUICK_REACTIONS.map((emoji) => (
                            <button
                                key={emoji}
                                onClick={() => { onReact(messageId, emoji); setShowPicker(false); }}
                                className={cn(
                                    'w-8 h-8 flex items-center justify-center rounded-lg text-lg',
                                    'hover:bg-white/[0.08] hover:scale-125 transition-all active:scale-95',
                                    hasUserReacted(emoji) && 'bg-indigo-500/20'
                                )}
                            >
                                {emoji}
                            </button>
                        ))}
                    </div>
                ) : (
                    <button
                        onClick={() => setShowPicker(true)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-[#0d1224]/90 border border-white/[0.08] text-sm hover:bg-white/[0.08] hover:scale-110 transition-all"
                    >
                        😊
                    </button>
                )}
            </div>
        </div>
    );
};
