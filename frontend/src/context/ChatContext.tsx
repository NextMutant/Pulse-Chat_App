import React, { createContext, useContext, useState, useEffect, type ReactNode, useCallback } from 'react';
import type { Conversation, Message, TypingUser, Reaction, LinkPreview } from '../types';
import { chatService } from '../services';
import { getSocket } from '../services/socket';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

interface ChatContextType {
    conversations: Conversation[];
    activeConversation: Conversation | null;
    messages: Message[];
    typingUsers: TypingUser[];
    onlineUsers: Set<string>;
    isLoadingConversations: boolean;
    isLoadingMessages: boolean;
    replyingTo: Message | null;
    setActiveConversation: (conversation: Conversation | null) => void;
    fetchConversations: () => Promise<void>;
    fetchMessages: (conversationId: string) => Promise<void>;
    sendMessage: (content: string) => Promise<void>;
    sendImageMessage: (url: string, filename: string, mimetype: string, size: number) => Promise<void>;
    deleteMessage: (messageId: string) => Promise<void>;
    editMessage: (messageId: string, content: string) => Promise<void>;
    editingMessage: Message | null;
    setEditingMessage: (message: Message | null) => void;
    toggleReaction: (messageId: string, emoji: string) => Promise<void>;
    setReplyingTo: (message: Message | null) => void;
    startTyping: () => void;
    stopTyping: () => void;
    startConversation: (userId: string) => Promise<Conversation>;
    createGroup: (name: string, participantIds: string[]) => Promise<Conversation>;
    sendGifMessage: (gifUrl: string) => Promise<void>;
    markAsRead: () => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { isAuthenticated } = useAuth();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
    const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
    const [isLoadingConversations, setIsLoadingConversations] = useState(false);
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);
    const [replyingTo, setReplyingTo] = useState<Message | null>(null);
    const [editingMessage, setEditingMessage] = useState<Message | null>(null);

    // Fetch all conversations
    const fetchConversations = useCallback(async () => {
        if (!isAuthenticated) return;
        setIsLoadingConversations(true);
        try {
            const response = await chatService.getConversations();
            setConversations(response.conversations);
        } catch (error) {
            console.error('Failed to fetch conversations:', error);
        } finally {
            setIsLoadingConversations(false);
        }
    }, [isAuthenticated]);

    // Fetch messages for active conversation
    const fetchMessages = useCallback(async (conversationId: string) => {
        setIsLoadingMessages(true);
        try {
            const response = await chatService.getMessages(conversationId);
            setMessages(response.messages);
        } catch (error) {
            console.error('Failed to fetch messages:', error);
        } finally {
            setIsLoadingMessages(false);
        }
    }, []);

    // Send a message
    const sendMessage = async (content: string) => {
        if (!activeConversation || !content.trim()) return;

        try {
            const response = await chatService.sendMessage(
                activeConversation._id,
                content,
                'text',
                undefined,
                replyingTo?._id
            );
            setMessages(prev => [...prev, response.message]);
            setReplyingTo(null);

            // Update conversation's last message
            setConversations(prev => prev.map(conv =>
                conv._id === activeConversation._id
                    ? { ...conv, lastMessage: response.message, lastActivity: new Date().toISOString() }
                    : conv
            ));
        } catch (error) {
            console.error('Failed to send message:', error);
            toast.error('Failed to send message');
        }
    };

    // Send an image message
    const sendImageMessage = async (url: string, filename: string, mimetype: string, size: number) => {
        if (!activeConversation) return;

        try {
            const attachments = [{ url, filename, mimetype, size }];
            const response = await chatService.sendMessage(
                activeConversation._id,
                '',
                'image',
                attachments,
                replyingTo?._id
            );
            setMessages(prev => [...prev, response.message]);
            setReplyingTo(null);

            // Update conversation's last message
            setConversations(prev => prev.map(conv =>
                conv._id === activeConversation._id
                    ? { ...conv, lastMessage: response.message, lastActivity: new Date().toISOString() }
                    : conv
            ));
        } catch (error) {
            console.error('Failed to send image message:', error);
            toast.error('Failed to send image');
        }
    };

    // Toggle reaction on a message
    const toggleReaction = async (messageId: string, emoji: string) => {
        try {
            const response = await chatService.toggleReaction(messageId, emoji);
            setMessages(prev => prev.map(msg =>
                msg._id === messageId ? { ...msg, reactions: response.reactions } : msg
            ));
        } catch (error) {
            console.error('Failed to toggle reaction:', error);
        }
    };

    // Delete a message
    const deleteMessage = async (messageId: string) => {
        try {
            await chatService.deleteMessage(messageId);
            setMessages(prev => prev.map(msg =>
                msg._id === messageId ? { ...msg, isDeleted: true, content: 'This message was deleted' } : msg
            ));
            toast.success('Message deleted');
        } catch (error) {
            console.error('Failed to delete message:', error);
            toast.error('Failed to delete message');
        }
    };

    // Edit a message
    const editMessage = async (messageId: string, content: string) => {
        try {
            await chatService.editMessage(messageId, content);
            setMessages(prev => prev.map(msg =>
                msg._id === messageId ? { ...msg, content, isEdited: true, editedAt: new Date().toISOString() } : msg
            ));
            setEditingMessage(null);
            toast.success('Message edited');
        } catch (error: any) {
            console.error('Failed to edit message:', error);
            toast.error(error.response?.data?.message || 'Failed to edit message');
        }
    };

    // Send a GIF message
    const sendGifMessage = async (gifUrl: string) => {
        if (!activeConversation) return;
        try {
            const response = await chatService.sendMessage(
                activeConversation._id,
                gifUrl,
                'gif',
                [],
                replyingTo?._id
            );
            setMessages(prev => [...prev, response.message]);
            setReplyingTo(null);
        } catch (error) {
            console.error('Failed to send GIF:', error);
            toast.error('Failed to send GIF');
        }
    };

    // Typing indicators
    const startTyping = () => {
        const socket = getSocket();
        if (socket && activeConversation) {
            socket.emit('typing:start', { conversationId: activeConversation._id });
        }
    };

    const stopTyping = () => {
        const socket = getSocket();
        if (socket && activeConversation) {
            socket.emit('typing:stop', { conversationId: activeConversation._id });
        }
    };

    // Start or get a conversation
    const startConversation = async (userId: string): Promise<Conversation> => {
        const response = await chatService.getOrCreateConversation(userId);
        const conversation = response.conversation;

        // Add to conversations if not already present
        setConversations(prev => {
            const exists = prev.find(c => c._id === conversation._id);
            if (!exists) {
                return [conversation, ...prev];
            }
            return prev;
        });

        return conversation;
    };

    // Create a group chat
    const createGroup = async (name: string, participantIds: string[]): Promise<Conversation> => {
        const response = await chatService.createGroup(name, participantIds);
        const conversation = response.conversation;

        setConversations(prev => [conversation, ...prev]);
        return conversation;
    };

    // Mark messages as read
    const markAsRead = async () => {
        if (!activeConversation) return;
        try {
            await chatService.markAsRead(activeConversation._id);
            setConversations(prev => prev.map(conv =>
                conv._id === activeConversation._id ? { ...conv, unreadCount: 0 } : conv
            ));
        } catch (error) {
            console.error('Failed to mark as read:', error);
        }
    };

    // Clear replyingTo and editingMessage when conversation changes
    useEffect(() => {
        setReplyingTo(null);
        setEditingMessage(null);
    }, [activeConversation]);

    // Socket event listeners
    useEffect(() => {
        if (!isAuthenticated) return;

        const socket = getSocket();
        if (!socket) return;

        // Join active conversation room
        if (activeConversation) {
            socket.emit('join:conversation', activeConversation._id);
        }

        // New message handler
        const handleNewMessage = (data: { message: Message; conversationId: string }) => {
            const { message, conversationId } = data;

            // If message is for active conversation, add to messages
            if (activeConversation && conversationId === activeConversation._id) {
                setMessages(prev => {
                    const exists = prev.find(m => m._id === message._id);
                    if (!exists) {
                        return [...prev, message];
                    }
                    return prev;
                });
            }

            // Update conversations list
            setConversations(prev => {
                const updated = prev.map(conv => {
                    if (conv._id === conversationId) {
                        const isActive = activeConversation?._id === conversationId;
                        return {
                            ...conv,
                            lastMessage: message,
                            lastActivity: new Date().toISOString(),
                            unreadCount: isActive ? conv.unreadCount : conv.unreadCount + 1,
                        };
                    }
                    return conv;
                });
                return updated.sort((a, b) =>
                    new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime()
                );
            });

            // Show toast if not in active conversation
            if (!activeConversation || conversationId !== activeConversation._id) {
                const senderName = typeof message.sender === 'object' ? message.sender.displayName : 'Someone';
                toast(message.content.substring(0, 50), {
                    icon: '💬',
                    duration: 4000,
                });

                // Browser notification
                if (Notification.permission === 'granted') {
                    new Notification(senderName, {
                        body: message.content.substring(0, 100),
                        icon: typeof message.sender === 'object' ? message.sender.avatar : undefined,
                    });
                }
            }
        };

        // Message read handler
        const handleMessageRead = (data: { conversationId: string; readBy: string; readAt: string }) => {
            if (activeConversation && data.conversationId === activeConversation._id) {
                setMessages(prev => prev.map(msg => ({
                    ...msg,
                    isRead: true,
                    readAt: data.readAt,
                })));
            }
        };

        // Message deleted handler
        const handleMessageDeleted = (data: { messageId: string; conversationId: string }) => {
            if (activeConversation && data.conversationId === activeConversation._id) {
                setMessages(prev => prev.map(msg =>
                    msg._id === data.messageId
                        ? { ...msg, isDeleted: true, content: 'This message was deleted' }
                        : msg
                ));
            }
        };

        // Message edited handler
        const handleMessageEdited = (data: { messageId: string; conversationId: string; content: string; isEdited: boolean; editedAt: string }) => {
            if (activeConversation && data.conversationId === activeConversation._id) {
                setMessages(prev => prev.map(msg =>
                    msg._id === data.messageId
                        ? { ...msg, content: data.content, isEdited: data.isEdited, editedAt: data.editedAt }
                        : msg
                ));
            }
        };

        // Reaction handler
        const handleReaction = (data: { messageId: string; conversationId: string; reactions: Reaction[] }) => {
            if (activeConversation && data.conversationId === activeConversation._id) {
                setMessages(prev => prev.map(msg =>
                    msg._id === data.messageId ? { ...msg, reactions: data.reactions } : msg
                ));
            }
        };

        // Link preview handler
        const handleLinkPreview = (data: { messageId: string; conversationId: string; linkPreview: LinkPreview }) => {
            if (activeConversation && data.conversationId === activeConversation._id) {
                setMessages(prev => prev.map(msg =>
                    msg._id === data.messageId ? { ...msg, linkPreview: data.linkPreview } : msg
                ));
            }
        };

        // New conversation handler (for group creation notifications)
        const handleNewConversation = (data: { conversation: Conversation }) => {
            setConversations(prev => {
                const exists = prev.find(c => c._id === data.conversation._id);
                if (!exists) {
                    return [data.conversation, ...prev];
                }
                return prev;
            });
        };

        // Conversation updated handler
        const handleConversationUpdated = (data: { conversation: Conversation }) => {
            setConversations(prev => prev.map(conv =>
                conv._id === data.conversation._id ? { ...data.conversation, unreadCount: conv.unreadCount } : conv
            ));
            // If it's the active conversation, update it too
            if (activeConversation && activeConversation._id === data.conversation._id) {
                setActiveConversation(data.conversation);
            }
        };

        // Left conversation handler
        const handleLeftConversation = (data: { conversationId: string }) => {
            setConversations(prev => prev.filter(c => c._id !== data.conversationId));
            if (activeConversation && activeConversation._id === data.conversationId) {
                setActiveConversation(null);
                setMessages([]);
            }
        };

        // Typing handlers
        const handleUserTyping = (data: { conversationId: string; user: TypingUser }) => {
            if (activeConversation && data.conversationId === activeConversation._id) {
                setTypingUsers(prev => {
                    const exists = prev.find(u => u._id === data.user._id);
                    if (!exists) {
                        return [...prev, data.user];
                    }
                    return prev;
                });
            }
        };

        const handleUserStopTyping = (data: { conversationId: string; userId: string }) => {
            if (activeConversation && data.conversationId === activeConversation._id) {
                setTypingUsers(prev => prev.filter(u => u._id !== data.userId));
            }
        };

        // Online status handlers
        const handleUserOnline = (data: { userId: string; isOnline: boolean }) => {
            setOnlineUsers(prev => new Set(prev).add(data.userId));
        };

        const handleUserOffline = (data: { userId: string; isOnline: boolean }) => {
            setOnlineUsers(prev => {
                const updated = new Set(prev);
                updated.delete(data.userId);
                return updated;
            });
        };

        socket.on('message:new', handleNewMessage);
        socket.on('message:read', handleMessageRead);
        socket.on('message:deleted', handleMessageDeleted);
        socket.on('message:edited', handleMessageEdited);
        socket.on('message:reaction', handleReaction);
        socket.on('message:linkPreview', handleLinkPreview);
        socket.on('conversation:new', handleNewConversation);
        socket.on('conversation:updated', handleConversationUpdated);
        socket.on('conversation:left', handleLeftConversation);
        socket.on('user:typing', handleUserTyping);
        socket.on('user:stopTyping', handleUserStopTyping);
        socket.on('user:online', handleUserOnline);
        socket.on('user:offline', handleUserOffline);

        return () => {
            if (activeConversation) {
                socket.emit('leave:conversation', activeConversation._id);
            }
            socket.off('message:new', handleNewMessage);
            socket.off('message:read', handleMessageRead);
            socket.off('message:deleted', handleMessageDeleted);
            socket.off('message:edited', handleMessageEdited);
            socket.off('message:reaction', handleReaction);
            socket.off('message:linkPreview', handleLinkPreview);
            socket.off('conversation:new', handleNewConversation);
            socket.off('conversation:updated', handleConversationUpdated);
            socket.off('conversation:left', handleLeftConversation);
            socket.off('user:typing', handleUserTyping);
            socket.off('user:stopTyping', handleUserStopTyping);
            socket.off('user:online', handleUserOnline);
            socket.off('user:offline', handleUserOffline);
        };
    }, [isAuthenticated, activeConversation]);

    // Fetch conversations on auth
    useEffect(() => {
        if (isAuthenticated) {
            fetchConversations();

            // Request notification permission
            if ('Notification' in window && Notification.permission === 'default') {
                Notification.requestPermission();
            }
        }
    }, [isAuthenticated, fetchConversations]);

    return (
        <ChatContext.Provider
            value={{
                conversations,
                activeConversation,
                messages,
                typingUsers,
                onlineUsers,
                isLoadingConversations,
                isLoadingMessages,
                replyingTo,
                editingMessage,
                setEditingMessage,
                setActiveConversation,
                fetchConversations,
                fetchMessages,
                sendMessage,
                sendImageMessage,
                sendGifMessage,
                deleteMessage,
                editMessage,
                toggleReaction,
                setReplyingTo,
                startTyping,
                stopTyping,
                startConversation,
                createGroup,
                markAsRead,
            }}
        >
            {children}
        </ChatContext.Provider>
    );
};

export const useChat = () => {
    const context = useContext(ChatContext);
    if (context === undefined) {
        throw new Error('useChat must be used within a ChatProvider');
    }
    return context;
};
