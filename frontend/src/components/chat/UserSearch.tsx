import React from 'react';
import type { User } from '../../types';
import { userService } from '../../services';
import { useChat } from '../../context/ChatContext';
import { SearchInput, Avatar } from '../ui';
import { Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';

interface UserSearchProps {
    onSelect?: (conversation: any) => void;
}

export const UserSearch: React.FC<UserSearchProps> = ({ onSelect }) => {
    const { startConversation, setActiveConversation, fetchMessages, onlineUsers } = useChat();
    const [query, setQuery] = useState('');
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    useEffect(() => {
        const searchUsers = async () => {
            if (query.trim().length < 2) {
                setUsers([]);
                setHasSearched(false);
                return;
            }

            setIsLoading(true);
            try {
                const response = await userService.searchUsers(query);
                setUsers(response.users);
                setHasSearched(true);
            } catch (error) {
                console.error('Search failed:', error);
            } finally {
                setIsLoading(false);
            }
        };

        const debounce = setTimeout(searchUsers, 300);
        return () => clearTimeout(debounce);
    }, [query]);

    const handleSelectUser = async (user: User) => {
        try {
            const conversation = await startConversation(user._id);
            setActiveConversation(conversation);
            await fetchMessages(conversation._id);
            setQuery('');
            setUsers([]);
            onSelect?.(conversation);
        } catch (error) {
            console.error('Failed to start conversation:', error);
        }
    };

    return (
        <div className="relative">
            <SearchInput
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onClear={() => setQuery('')}
                placeholder="Search users..."
            />

            {/* Results dropdown */}
            {(users.length > 0 || (hasSearched && !isLoading)) && (
                <div className="absolute top-full left-0 right-0 mt-2 glass rounded-2xl shadow-2xl shadow-black/30 overflow-hidden z-50 max-h-72 overflow-y-auto animate-slide-up">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                        </div>
                    ) : users.length > 0 ? (
                        <div className="py-1">
                            {users.map((user) => (
                                <button
                                    key={user._id}
                                    onClick={() => handleSelectUser(user)}
                                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/[0.04] transition-colors"
                                >
                                    <Avatar
                                        src={user.avatar}
                                        name={user.displayName}
                                        size="md"
                                        isOnline={onlineUsers.has(user._id)}
                                        showStatus
                                    />
                                    <div className="text-left">
                                        <p className="font-medium text-sm text-slate-200">{user.displayName}</p>
                                        <p className="text-xs text-slate-600">{user.email}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="py-8 text-center">
                            <p className="text-sm text-slate-500">No users found</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
