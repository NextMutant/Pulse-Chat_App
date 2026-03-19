import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { EmojiPicker } from './EmojiPicker';
import { ImageUpload } from './ImageUpload';
import { GifPicker } from './GifPicker';
import { Send, Smile, ImagePlus, X, Reply, ImageIcon, Pencil, Film } from 'lucide-react';
import { cn } from '../../utils';

export const ChatInput: React.FC = () => {
    const { sendMessage, sendImageMessage, sendGifMessage, editMessage, startTyping, stopTyping, activeConversation, replyingTo, setReplyingTo, editingMessage, setEditingMessage } = useChat();
    const [message, setMessage] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showImageUpload, setShowImageUpload] = useState(false);
    const [showGifPicker, setShowGifPicker] = useState(false);
    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    // Auto-focus on conversation change
    useEffect(() => {
        if (activeConversation && inputRef.current) {
            inputRef.current.focus();
        }
    }, [activeConversation]);

    // Focus when replying
    useEffect(() => {
        if (replyingTo && inputRef.current) {
            inputRef.current.focus();
        }
    }, [replyingTo]);

    // Pre-fill input when editing
    useEffect(() => {
        if (editingMessage && inputRef.current) {
            setMessage(editingMessage.content);
            inputRef.current.focus();
            // Move cursor to end
            setTimeout(() => {
                if (inputRef.current) {
                    inputRef.current.selectionStart = inputRef.current.selectionEnd = editingMessage.content.length;
                }
            }, 0);
        }
    }, [editingMessage]);

    // Close panels when conversation changes
    useEffect(() => {
        setShowEmojiPicker(false);
        setShowImageUpload(false);
        setShowGifPicker(false);
    }, [activeConversation]);

    const handleTyping = () => {
        if (!isTyping) {
            setIsTyping(true);
            startTyping();
        }

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        typingTimeoutRef.current = setTimeout(() => {
            setIsTyping(false);
            stopTyping();
        }, 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!message.trim() || !activeConversation) return;

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }
        setIsTyping(false);
        stopTyping();

        const messageToSend = message;
        setMessage('');

        // Reset textarea height
        if (inputRef.current) {
            inputRef.current.style.height = 'auto';
        }

        if (editingMessage) {
            await editMessage(editingMessage._id, messageToSend);
        } else {
            await sendMessage(messageToSend);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
        if (e.key === 'Escape') {
            if (editingMessage) {
                setEditingMessage(null);
                setMessage('');
            } else if (replyingTo) {
                setReplyingTo(null);
            }
        }
    };

    const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const target = e.target;
        target.style.height = 'auto';
        target.style.height = Math.min(target.scrollHeight, 120) + 'px';
        setMessage(target.value);
        handleTyping();
    };

    const handleEmojiSelect = (emoji: string) => {
        const textarea = inputRef.current;
        if (textarea) {
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const newMessage = message.substring(0, start) + emoji + message.substring(end);
            setMessage(newMessage);
            setTimeout(() => {
                textarea.selectionStart = textarea.selectionEnd = start + emoji.length;
                textarea.focus();
            }, 0);
        } else {
            setMessage(prev => prev + emoji);
        }
    };

    const handleImageUploaded = async (url: string, filename: string, mimetype: string, size: number) => {
        setShowImageUpload(false);
        await sendImageMessage(url, filename, mimetype, size);
    };

    const handleGifSelect = async (gifUrl: string) => {
        setShowGifPicker(false);
        await sendGifMessage(gifUrl);
    };

    if (!activeConversation) return null;

    const replySender = replyingTo && typeof replyingTo.sender === 'object' ? replyingTo.sender : null;

    return (
        <div className="border-t border-white/[0.06] shrink-0">
            {/* Panels render above the input */}
            {showImageUpload && (
                <div className="p-3 pb-0 border-b border-white/[0.06]">
                    <ImageUpload
                        onImageUploaded={handleImageUploaded}
                        onClose={() => setShowImageUpload(false)}
                    />
                </div>
            )}

            {showEmojiPicker && (
                <div className="p-3 pb-0 border-b border-white/[0.06]">
                    <EmojiPicker
                        onSelect={handleEmojiSelect}
                        onClose={() => setShowEmojiPicker(false)}
                    />
                </div>
            )}

            {showGifPicker && (
                <div className="p-3 pb-0 border-b border-white/[0.06]">
                    <GifPicker
                        onSelect={handleGifSelect}
                        onClose={() => setShowGifPicker(false)}
                    />
                </div>
            )}

            {/* Reply bar */}
            {replyingTo && !editingMessage && (
                <div className="px-4 pt-3 pb-1">
                    <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                        <Reply className="w-4 h-4 text-indigo-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-medium text-indigo-400">
                                Replying to {replySender?.displayName || 'User'}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                                {replyingTo.messageType === 'image' ? (
                                    <span className="flex items-center gap-1">
                                        <ImageIcon className="w-3 h-3" /> Image
                                    </span>
                                ) : (
                                    replyingTo.content
                                )}
                            </p>
                        </div>
                        <button
                            onClick={() => setReplyingTo(null)}
                            className="p-1 text-slate-600 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors shrink-0"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Editing bar */}
            {editingMessage && (
                <div className="px-4 pt-3 pb-1">
                    <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-amber-500/[0.06] border border-amber-500/20">
                        <Pencil className="w-4 h-4 text-amber-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-medium text-amber-400">
                                Editing message
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                                {editingMessage.content}
                            </p>
                        </div>
                        <button
                            onClick={() => { setEditingMessage(null); setMessage(''); }}
                            className="p-1 text-slate-600 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors shrink-0"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="p-4">
                <div className={cn(
                    'flex items-end gap-2 p-2 rounded-2xl transition-all duration-300',
                    'bg-white/[0.03] border border-white/[0.06]',
                    'focus-within:bg-white/[0.05] focus-within:border-indigo-500/20 focus-within:shadow-[0_0_0_3px_rgba(99,102,241,0.06)]'
                )}>
                    <button
                        type="button"
                        onClick={() => { setShowImageUpload(!showImageUpload); setShowEmojiPicker(false); setShowGifPicker(false); }}
                        className={cn(
                            'p-2 rounded-xl transition-colors shrink-0',
                            showImageUpload
                                ? 'text-indigo-400 bg-indigo-500/10'
                                : 'text-slate-600 hover:text-slate-400 hover:bg-white/[0.06]'
                        )}
                    >
                        <ImagePlus className="w-5 h-5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => { setShowGifPicker(!showGifPicker); setShowEmojiPicker(false); setShowImageUpload(false); }}
                        className={cn(
                            'p-2 rounded-xl transition-colors shrink-0',
                            showGifPicker
                                ? 'text-indigo-400 bg-indigo-500/10'
                                : 'text-slate-600 hover:text-slate-400 hover:bg-white/[0.06]'
                        )}
                    >
                        <Film className="w-5 h-5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => { setShowEmojiPicker(!showEmojiPicker); setShowImageUpload(false); setShowGifPicker(false); }}
                        className={cn(
                            'p-2 rounded-xl transition-colors shrink-0',
                            showEmojiPicker
                                ? 'text-indigo-400 bg-indigo-500/10'
                                : 'text-slate-600 hover:text-slate-400 hover:bg-white/[0.06]'
                        )}
                    >
                        <Smile className="w-5 h-5" />
                    </button>

                    <textarea
                        ref={inputRef}
                        value={message}
                        onChange={handleInput}
                        onKeyDown={handleKeyDown}
                        placeholder="Type a message..."
                        rows={1}
                        className={cn(
                            'flex-1 bg-transparent text-slate-200 placeholder-slate-600 resize-none',
                            'focus:outline-none text-sm py-2 leading-relaxed',
                            'max-h-[120px] overflow-y-auto'
                        )}
                    />

                    <button
                        type="submit"
                        disabled={!message.trim()}
                        className={cn(
                            'p-2.5 rounded-xl transition-all duration-300 shrink-0',
                            message.trim()
                                ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 active:scale-95'
                                : 'bg-white/[0.04] text-slate-700 cursor-not-allowed'
                        )}
                    >
                        <Send className="w-5 h-5" />
                    </button>
                </div>
            </form>
        </div>
    );
};
