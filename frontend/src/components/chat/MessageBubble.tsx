import React, { useState } from 'react';
import type { Message } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { formatMessageTime, cn } from '../../utils';
import { Check, CheckCheck, Trash2, MoreVertical, Reply, ImageIcon, Pencil } from 'lucide-react';
import { ImageLightbox } from '../ui/ImageLightbox';
import { ReactionBar } from './ReactionBar';
import { LinkPreviewCard } from './LinkPreviewCard';

interface MessageBubbleProps {
    message: Message;
    showAvatar?: boolean;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, showAvatar = true }) => {
    const { user } = useAuth();
    const { deleteMessage, toggleReaction, setReplyingTo, setEditingMessage } = useChat();
    const [showMenu, setShowMenu] = useState(false);
    const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

    const sender = typeof message.sender === 'object' ? message.sender : null;
    const isMine = sender?._id === user?._id;
    const isImage = message.messageType === 'image' && message.attachments && message.attachments.length > 0;
    const isGif = message.messageType === 'gif';
    const isSystem = message.messageType === 'system';

    // Can edit: own text messages, within 15 minutes
    const canEdit = isMine && message.messageType === 'text' && !message.isDeleted &&
        (Date.now() - new Date(message.createdAt).getTime()) < 15 * 60 * 1000;

    const handleDelete = async () => {
        await deleteMessage(message._id);
        setShowMenu(false);
    };

    const handleEdit = () => {
        setEditingMessage(message);
        setShowMenu(false);
    };

    // System messages
    if (isSystem) {
        return (
            <div className="flex justify-center my-3">
                <div className="px-4 py-1.5 rounded-full text-[11px] text-slate-500 bg-white/[0.03] border border-white/[0.04]">
                    {message.content}
                </div>
            </div>
        );
    }

    if (message.isDeleted) {
        return (
            <div className={cn('flex mb-3', isMine ? 'justify-end' : 'justify-start', isMine ? 'msg-sent' : 'msg-received')}>
                <div className="px-4 py-2.5 rounded-2xl italic text-slate-600 text-xs bg-white/[0.03] border border-white/[0.04]">
                    🚫 This message was deleted
                </div>
            </div>
        );
    }

    // Reply preview data
    const replyMsg = message.replyTo;
    const replySender = replyMsg && typeof replyMsg.sender === 'object' ? replyMsg.sender : null;

    return (
        <>
            <div className={cn(
                'flex mb-1 group',
                isMine ? 'justify-end' : 'justify-start',
                isMine ? 'msg-sent' : 'msg-received'
            )}>
                <div className={cn('flex items-end gap-2 max-w-[70%]', isMine ? 'flex-row-reverse' : '')}>
                    {/* Avatar for other users */}
                    {!isMine && showAvatar && sender && (
                        <img
                            src={sender.avatar}
                            alt={sender.displayName}
                            className="w-7 h-7 rounded-full object-cover ring-1 ring-white/10 shrink-0"
                        />
                    )}
                    {!isMine && !showAvatar && <div className="w-7 shrink-0" />}

                    <div className="relative">
                        {/* Message bubble */}
                        <div
                            className={cn(
                                'rounded-2xl text-sm leading-relaxed overflow-hidden',
                                isImage || isGif ? 'p-1' : 'px-4 py-2.5',
                                isMine
                                    ? (isImage || isGif)
                                        ? 'bg-indigo-600/20 border border-indigo-500/20 rounded-br-md'
                                        : 'bg-gradient-to-br from-indigo-600 to-indigo-700 text-white rounded-br-md shadow-lg shadow-indigo-500/10'
                                    : (isImage || isGif)
                                        ? 'bg-white/[0.04] border border-white/[0.06] rounded-bl-md'
                                        : 'bg-white/[0.06] text-slate-200 rounded-bl-md border border-white/[0.06]'
                            )}
                        >
                            {/* Reply quote */}
                            {replyMsg && (
                                <div className={cn(
                                    'mb-2 px-3 py-2 rounded-lg border-l-2 text-xs',
                                    isMine
                                        ? 'bg-white/10 border-cyan-400'
                                        : 'bg-white/[0.04] border-indigo-500',
                                    isImage && 'mx-1 mt-1'
                                )}>
                                    <p className={cn(
                                        'font-medium mb-0.5',
                                        isMine ? 'text-cyan-300' : 'text-indigo-400'
                                    )}>
                                        {replySender?.displayName || 'User'}
                                    </p>
                                    <p className={cn(
                                        'truncate',
                                        isMine ? 'text-white/70' : 'text-slate-400'
                                    )}>
                                        {replyMsg.messageType === 'image' ? (
                                            <span className="flex items-center gap-1">
                                                <ImageIcon className="w-3 h-3" /> Image
                                            </span>
                                        ) : (
                                            replyMsg.content
                                        )}
                                    </p>
                                </div>
                            )}

                            {isImage ? (
                                /* Image message */
                                <div>
                                    <img
                                        src={message.attachments![0].url}
                                        alt="Shared image"
                                        className="rounded-xl max-w-[300px] max-h-[300px] object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                        onClick={() => setLightboxSrc(message.attachments![0].url)}
                                        loading="lazy"
                                    />
                                    {message.content && message.content !== '📷 Image' && (
                                        <p className={cn(
                                            'px-3 py-2 whitespace-pre-wrap break-words text-sm',
                                            isMine ? 'text-white' : 'text-slate-200'
                                        )}>
                                            {message.content}
                                        </p>
                                    )}
                                </div>
                            ) : isGif ? (
                                /* GIF message */
                                <img
                                    src={message.content}
                                    alt="GIF"
                                    className="rounded-xl max-w-[280px] max-h-[280px] object-cover"
                                    loading="lazy"
                                />
                            ) : (
                                /* Text message */
                                <p className="whitespace-pre-wrap break-words">{message.content}</p>
                            )}

                            {/* Link preview */}
                            {message.linkPreview && (
                                <LinkPreviewCard preview={message.linkPreview} />
                            )}
                        </div>

                        {/* Reactions */}
                        <ReactionBar
                            messageId={message._id}
                            reactions={message.reactions || []}
                            onReact={toggleReaction}
                            isSent={isMine}
                        />

                        {/* Time, edited badge, and read status */}
                        <div className={cn(
                            'flex items-center gap-1 mt-1 text-[10px] text-slate-600',
                            isMine ? 'justify-end' : ''
                        )}>
                            <span>{formatMessageTime(message.createdAt)}</span>
                            {message.isEdited && (
                                <span className="text-slate-600 italic">edited</span>
                            )}
                            {isMine && (
                                message.isRead ? (
                                    <CheckCheck className="w-3.5 h-3.5 text-cyan-400" />
                                ) : (
                                    <Check className="w-3.5 h-3.5 text-slate-500" />
                                )
                            )}
                        </div>

                        {/* Action menu */}
                        <div className={cn(
                            'absolute -top-1 opacity-0 group-hover:opacity-100 transition-all duration-200 z-10',
                            isMine ? '-left-16' : '-right-16'
                        )}>
                            <div className="flex items-center gap-0.5">
                                <button
                                    onClick={() => setReplyingTo(message)}
                                    className="p-1.5 rounded-lg hover:bg-white/[0.06] text-slate-600 hover:text-slate-400 transition-colors"
                                    title="Reply"
                                >
                                    <Reply className="w-3.5 h-3.5" />
                                </button>
                                {isMine && (
                                    <div className="relative">
                                        <button
                                            onClick={() => setShowMenu(!showMenu)}
                                            className="p-1.5 rounded-lg hover:bg-white/[0.06] text-slate-600 hover:text-slate-400 transition-colors"
                                        >
                                            <MoreVertical className="w-3.5 h-3.5" />
                                        </button>

                                        {showMenu && (
                                            <>
                                                <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                                                <div className="absolute right-0 top-full mt-1 glass rounded-xl shadow-xl py-1 z-20 min-w-[110px] animate-slide-up">
                                                    {canEdit && (
                                                        <button
                                                            onClick={handleEdit}
                                                            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-white/[0.06] transition-colors"
                                                        >
                                                            <Pencil className="w-3.5 h-3.5" />
                                                            Edit
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={handleDelete}
                                                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-red-500/[0.08] transition-colors"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                        Delete
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Image Lightbox */}
            {lightboxSrc && (
                <ImageLightbox
                    src={lightboxSrc}
                    onClose={() => setLightboxSrc(null)}
                />
            )}
        </>
    );
};
