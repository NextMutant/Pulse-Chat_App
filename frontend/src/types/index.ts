// User types
export interface User {
    _id: string;
    googleId?: string;
    email: string;
    displayName: string;
    avatar: string;
    bio: string;
    status: string;
    isOnline: boolean;
    lastSeen: string;
    theme?: 'light' | 'dark' | 'system';
    notificationsEnabled?: boolean;
    soundEnabled?: boolean;
    createdAt?: string;
    updatedAt?: string;
}

// Reaction type
export interface Reaction {
    emoji: string;
    users: string[];
}

// Link preview type
export interface LinkPreview {
    url: string;
    title: string;
    description?: string | null;
    image?: string | null;
    domain: string;
}

// Attachment type
export interface Attachment {
    url: string;
    filename?: string;
    mimetype?: string;
    size?: number;
}

// Reply message (populated subset)
export interface ReplyMessage {
    _id: string;
    content: string;
    sender: User | string;
    messageType: 'text' | 'image' | 'file' | 'gif' | 'system';
    attachments?: Attachment[];
}

// Message types
export interface Message {
    _id: string;
    conversationId: string;
    sender: User | string;
    content: string;
    messageType: 'text' | 'image' | 'file' | 'gif' | 'system';
    attachments?: Attachment[];
    replyTo?: ReplyMessage | null;
    reactions?: Reaction[];
    linkPreview?: LinkPreview | null;
    isRead: boolean;
    readAt: string | null;
    isDeleted: boolean;
    deletedAt: string | null;
    isEdited?: boolean;
    editedAt?: string | null;
    createdAt: string;
    updatedAt?: string;
}

// Conversation types
export interface Conversation {
    _id: string;
    participants: User[];
    lastMessage: Message | null;
    lastActivity: string;
    unreadCount: number;
    type: 'direct' | 'group';
    name?: string;
    groupAvatar?: string | null;
    admin?: string | null;
    createdAt: string;
}

// Auth types
export interface AuthState {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
}

// API Response types
export interface ApiResponse<T> {
    success: boolean;
    message?: string;
    data?: T;
}

// Socket events
export interface SocketEvents {
    'user:online': { userId: string; isOnline: boolean };
    'user:offline': { userId: string; isOnline: boolean; lastSeen: string };
    'message:new': { message: Message; conversationId: string };
    'message:read': { conversationId: string; readBy: string; readAt: string };
    'message:deleted': { messageId: string; conversationId: string };
    'message:edited': { messageId: string; conversationId: string; content: string; isEdited: boolean; editedAt: string };
    'message:reaction': { messageId: string; conversationId: string; reactions: Reaction[] };
    'message:linkPreview': { messageId: string; conversationId: string; linkPreview: LinkPreview };
    'user:typing': { conversationId: string; user: Partial<User> };
    'user:stopTyping': { conversationId: string; userId: string };
    'conversation:new': { conversation: Conversation };
    'conversation:updated': { conversation: Conversation };
    'conversation:left': { conversationId: string };
}

// Typing indicator state
export interface TypingUser {
    _id: string;
    displayName: string;
    avatar?: string;
}
