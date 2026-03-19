import api from './api';
import type { User, Conversation, Message, Reaction } from '../types';

// Auth services
export const authService = {
    getCurrentUser: async () => {
        const response = await api.get<{ success: boolean; user: User }>('/auth/me');
        return response.data;
    },

    logout: async () => {
        const response = await api.post('/auth/logout');
        return response.data;
    },
};

// User services
export const userService = {
    searchUsers: async (query: string) => {
        const response = await api.get<{ success: boolean; users: User[] }>(`/api/users/search?q=${query}`);
        return response.data;
    },

    getAllUsers: async () => {
        const response = await api.get<{ success: boolean; users: User[] }>('/api/users/all');
        return response.data;
    },

    getUserProfile: async (userId: string) => {
        const response = await api.get<{ success: boolean; user: User }>(`/api/users/${userId}`);
        return response.data;
    },

    updateProfile: async (data: Partial<User>) => {
        const response = await api.put<{ success: boolean; user: User }>('/api/users/profile', data);
        return response.data;
    },

    savePushSubscription: async (subscription: PushSubscription) => {
        const response = await api.post('/api/users/push-subscription', { subscription });
        return response.data;
    },
};

// Upload services
export const uploadService = {
    uploadAvatar: async (file: File) => {
        const formData = new FormData();
        formData.append('avatar', file);
        const response = await api.post<{ success: boolean; url: string; user: User }>(
            '/api/upload/avatar',
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } }
        );
        return response.data;
    },

    uploadChatImage: async (file: File) => {
        const formData = new FormData();
        formData.append('image', file);
        const response = await api.post<{
            success: boolean;
            url: string;
            filename: string;
            mimetype: string;
            size: number;
        }>(
            '/api/upload/chat-image',
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } }
        );
        return response.data;
    },
};

// Chat services
export const chatService = {
    getConversations: async () => {
        const response = await api.get<{ success: boolean; conversations: Conversation[] }>('/api/chat/conversations');
        return response.data;
    },

    getOrCreateConversation: async (userId: string) => {
        const response = await api.get<{ success: boolean; conversation: Conversation }>(`/api/chat/conversations/${userId}`);
        return response.data;
    },

    getMessages: async (conversationId: string, page = 1) => {
        const response = await api.get<{ success: boolean; messages: Message[]; hasMore: boolean }>(
            `/api/chat/conversations/${conversationId}/messages?page=${page}`
        );
        return response.data;
    },

    sendMessage: async (
        conversationId: string,
        content: string,
        messageType = 'text',
        attachments?: Array<{ url: string; filename?: string; mimetype?: string; size?: number }>,
        replyTo?: string
    ) => {
        const response = await api.post<{ success: boolean; message: Message }>('/api/chat/messages', {
            conversationId,
            content,
            messageType,
            attachments,
            replyTo,
        });
        return response.data;
    },

    markAsRead: async (conversationId: string) => {
        const response = await api.post(`/api/chat/conversations/${conversationId}/read`);
        return response.data;
    },

    deleteMessage: async (messageId: string) => {
        const response = await api.delete(`/api/chat/messages/${messageId}`);
        return response.data;
    },

    // Reactions
    toggleReaction: async (messageId: string, emoji: string) => {
        const response = await api.post<{ success: boolean; reactions: Reaction[] }>(
            `/api/chat/messages/${messageId}/reactions`,
            { emoji }
        );
        return response.data;
    },

    // Group chat
    createGroup: async (name: string, participantIds: string[]) => {
        const response = await api.post<{ success: boolean; conversation: Conversation }>(
            '/api/chat/conversations/group',
            { name, participantIds }
        );
        return response.data;
    },

    updateGroup: async (conversationId: string, data: { name?: string; addMembers?: string[]; removeMembers?: string[] }) => {
        const response = await api.put<{ success: boolean; conversation: Conversation }>(
            `/api/chat/conversations/${conversationId}/group`,
            data
        );
        return response.data;
    },

    leaveGroup: async (conversationId: string) => {
        const response = await api.post(`/api/chat/conversations/${conversationId}/leave`);
        return response.data;
    },

    getSharedMedia: async (conversationId: string) => {
        const response = await api.get<{ success: boolean; images: any[]; links: any[] }>(
            `/api/chat/conversations/${conversationId}/media`
        );
        return response.data;
    },

    editMessage: async (messageId: string, content: string) => {
        const response = await api.put(`/api/chat/messages/${messageId}`, { content });
        return response.data;
    },
};
