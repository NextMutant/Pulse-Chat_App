import React, { useEffect, useRef, useState } from 'react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { MessageBubble } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { TypingIndicator } from './TypingIndicator';
import { ContactInfoPanel } from './ContactInfoPanel';
import { Avatar } from '../ui';
import { formatRelativeTime, formatMessageDate } from '../../utils';
import { Phone, Video, MoreVertical, ArrowLeft, MessageCircle, Users } from 'lucide-react';

interface ChatWindowProps {
    onBack?: () => void;
    isMobile?: boolean;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ onBack, isMobile }) => {
    const { user } = useAuth();
    const { activeConversation, messages, typingUsers, onlineUsers, isLoadingMessages, markAsRead } = useChat();
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [showInfoPanel, setShowInfoPanel] = useState(false);

    const isGroup = activeConversation?.type === 'group';
    const otherParticipant = !isGroup
        ? activeConversation?.participants.find(p => p._id !== user?._id)
        : null;
    const isOnline = otherParticipant ? onlineUsers.has(otherParticipant._id) : false;

    // Close panel when conversation changes
    useEffect(() => {
        setShowInfoPanel(false);
    }, [activeConversation?._id]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    useEffect(() => {
        if (activeConversation) {
            markAsRead();
        }
    }, [activeConversation, messages.length, markAsRead]);

    // Group messages by date
    const groupedMessages = messages.reduce((groups, message) => {
        const date = formatMessageDate(message.createdAt);
        if (!groups[date]) {
            groups[date] = [];
        }
        groups[date].push(message);
        return groups;
    }, {} as Record<string, typeof messages>);

    // Empty state
    if (!activeConversation) {
        return (
            <div className="flex-1 flex items-center justify-center relative">
                <div className="text-center animate-fade-in">
                    <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-gradient-to-br from-indigo-600/20 to-cyan-500/10 border border-indigo-500/10 flex items-center justify-center animate-float">
                        <MessageCircle className="w-9 h-9 text-indigo-400/60" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-300 mb-1.5">Select a conversation</h3>
                    <p className="text-sm text-slate-600">Choose a chat or search for someone new</p>
                </div>
            </div>
        );
    }

    // For direct chats, we still need otherParticipant
    if (!isGroup && !otherParticipant) {
        return (
            <div className="flex-1 flex items-center justify-center">
                <p className="text-slate-600 text-sm">Conversation unavailable</p>
            </div>
        );
    }

    // Header data
    const headerName = isGroup ? activeConversation.name : otherParticipant!.displayName;
    const headerSubtext = isGroup
        ? `${activeConversation.participants.length} members`
        : isOnline
            ? undefined
            : `Last seen ${formatRelativeTime(otherParticipant!.lastSeen)}`;

    return (
        <div className="flex-1 flex min-h-0 min-w-0">
            {/* Chat area */}
            <div className="flex-1 flex flex-col min-h-0 min-w-0 relative">
                {/* Chat Header */}
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.06] bg-[#0a0e1a]/80 backdrop-blur-xl relative z-10">
                    <button
                        onClick={() => setShowInfoPanel(!showInfoPanel)}
                        className="flex items-center gap-3 hover:bg-white/[0.03] -ml-2 pl-2 pr-3 py-1 rounded-xl transition-colors"
                    >
                        {isMobile && (
                            <button
                                onClick={(e) => { e.stopPropagation(); onBack?.(); }}
                                className="p-2 -ml-2 text-slate-500 hover:text-white hover:bg-white/[0.06] rounded-xl transition-colors"
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                        )}
                        {isGroup ? (
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center">
                                <Users className="w-5 h-5 text-white" />
                            </div>
                        ) : (
                            <Avatar
                                src={otherParticipant!.avatar}
                                name={otherParticipant!.displayName}
                                size="md"
                                isOnline={isOnline}
                                showStatus
                            />
                        )}
                        <div className="text-left">
                            <h2 className="font-semibold text-sm text-white tracking-tight">{headerName}</h2>
                            <p className="text-[11px] text-slate-500">
                                {isGroup ? (
                                    <span className="text-slate-500">{headerSubtext}</span>
                                ) : isOnline ? (
                                    <span className="text-emerald-400 flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                        Online
                                    </span>
                                ) : (
                                    headerSubtext
                                )}
                            </p>
                        </div>
                    </button>

                    <div className="flex items-center gap-0.5">
                        <button className="p-2.5 text-slate-600 hover:text-slate-300 hover:bg-white/[0.06] rounded-xl transition-colors">
                            <Phone className="w-4.5 h-4.5" />
                        </button>
                        <button className="p-2.5 text-slate-600 hover:text-slate-300 hover:bg-white/[0.06] rounded-xl transition-colors">
                            <Video className="w-4.5 h-4.5" />
                        </button>
                        <button className="p-2.5 text-slate-600 hover:text-slate-300 hover:bg-white/[0.06] rounded-xl transition-colors">
                            <MoreVertical className="w-4.5 h-4.5" />
                        </button>
                    </div>
                </div>

                {/* Gradient accent line */}
                <div className="h-px bg-gradient-to-r from-transparent via-indigo-500/20 to-transparent" />

                {/* Messages */}
                <div className="flex-1 overflow-y-auto min-h-0 p-5">
                    {isLoadingMessages ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="w-7 h-7 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {Object.entries(groupedMessages).map(([date, msgs]) => (
                                <div key={date}>
                                    {/* Date separator */}
                                    <div className="flex items-center gap-4 my-5">
                                        <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/[0.04]" />
                                        <span className="text-[10px] text-slate-600 font-medium tracking-wider uppercase">{date}</span>
                                        <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/[0.04]" />
                                    </div>

                                    {/* Messages for this date */}
                                    {msgs.map((message, index) => {
                                        const prevMessage = index > 0 ? msgs[index - 1] : null;
                                        const showAvatar = !prevMessage ||
                                            (typeof prevMessage.sender === 'object' &&
                                                typeof message.sender === 'object' &&
                                                prevMessage.sender._id !== message.sender._id);

                                        return (
                                            <MessageBubble
                                                key={message._id}
                                                message={message}
                                                showAvatar={showAvatar}
                                            />
                                        );
                                    })}
                                </div>
                            ))}

                            {/* Typing indicator */}
                            {typingUsers.length > 0 && (
                                <TypingIndicator users={typingUsers} />
                            )}

                            <div ref={messagesEndRef} />
                        </div>
                    )}
                </div>

                <ChatInput />
            </div>

            {/* Contact Info Panel */}
            {showInfoPanel && (
                <ContactInfoPanel
                    conversation={activeConversation}
                    currentUserId={user!._id}
                    isOnline={isOnline}
                    onClose={() => setShowInfoPanel(false)}
                />
            )}
        </div>
    );
};
