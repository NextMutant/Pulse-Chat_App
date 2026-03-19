import React from 'react';
import type { Conversation, User } from '../../types';
import { Avatar } from '../ui';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { formatRelativeTime, cn } from '../../utils';
import { Users } from 'lucide-react';

interface ConversationListProps {
    onSelectConversation?: () => void;
}

export const ConversationList: React.FC<ConversationListProps> = ({ onSelectConversation }) => {
    const { user } = useAuth();
    const { conversations, activeConversation, setActiveConversation, fetchMessages, onlineUsers, isLoadingConversations } = useChat();

    const getOtherParticipant = (conversation: Conversation): User | null => {
        if (!user) return null;
        return conversation.participants.find(p => p._id !== user._id) || null;
    };

    const handleSelectConversation = async (conversation: Conversation) => {
        setActiveConversation(conversation);
        await fetchMessages(conversation._id);
        onSelectConversation?.();
    };

    if (isLoadingConversations) {
        return (
            <div className="flex items-center justify-center h-40">
                <div className="w-7 h-7 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (conversations.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-40 text-center px-4">
                <div className="w-12 h-12 rounded-2xl bg-white/[0.04] flex items-center justify-center mb-3">
                    <span className="text-xl">💬</span>
                </div>
                <p className="text-slate-400 text-sm mb-1">No conversations yet</p>
                <p className="text-xs text-slate-600">Search for users to start chatting</p>
            </div>
        );
    }

    return (
        <div className="space-y-0.5">
            {conversations.map((conversation) => {
                const isGroup = conversation.type === 'group';
                const otherUser = !isGroup ? getOtherParticipant(conversation) : null;

                // For direct chats, skip if no other participant
                if (!isGroup && !otherUser) return null;

                const isActive = activeConversation?._id === conversation._id;
                const isOnline = otherUser ? onlineUsers.has(otherUser._id) : false;
                const lastMessage = conversation.lastMessage;
                const lastMessageText = lastMessage?.isDeleted
                    ? '🚫 Message deleted'
                    : lastMessage?.content
                        ? lastMessage.content.substring(0, 35) + (lastMessage.content.length > 35 ? '...' : '')
                        : '';

                const displayName = isGroup ? conversation.name : otherUser!.displayName;

                return (
                    <button
                        key={conversation._id}
                        onClick={() => handleSelectConversation(conversation)}
                        className={cn(
                            'w-full flex items-center gap-3 p-3 rounded-2xl transition-all duration-200',
                            'hover:bg-white/[0.04]',
                            isActive
                                ? 'bg-indigo-500/[0.08] border border-indigo-500/20 shadow-sm shadow-indigo-500/5'
                                : 'border border-transparent'
                        )}
                    >
                        {isGroup ? (
                            <div className="relative shrink-0">
                                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center">
                                    <Users className="w-5 h-5 text-white" />
                                </div>
                            </div>
                        ) : (
                            <Avatar
                                src={otherUser!.avatar}
                                name={otherUser!.displayName}
                                size="lg"
                                isOnline={isOnline}
                                showStatus
                            />
                        )}
                        <div className="flex-1 text-left min-w-0">
                            <div className="flex items-center justify-between mb-0.5">
                                <h3 className={cn(
                                    'font-medium text-sm truncate',
                                    isActive ? 'text-white' : 'text-slate-300'
                                )}>
                                    {displayName}
                                </h3>
                                {lastMessage && (
                                    <span className="text-[10px] text-slate-600 ml-2 shrink-0">
                                        {formatRelativeTime(lastMessage.createdAt)}
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center justify-between">
                                <p className={cn(
                                    'text-xs truncate',
                                    conversation.unreadCount > 0 ? 'text-slate-400' : 'text-slate-600'
                                )}>
                                    {lastMessageText || (isGroup ? 'Group created' : 'Start a conversation')}
                                </p>
                                {conversation.unreadCount > 0 && (
                                    <span className="ml-2 shrink-0 px-1.5 py-0.5 bg-indigo-500 text-white text-[10px] font-bold rounded-full min-w-[18px] text-center">
                                        {conversation.unreadCount}
                                    </span>
                                )}
                            </div>
                        </div>
                    </button>
                );
            })}
        </div>
    );
};
