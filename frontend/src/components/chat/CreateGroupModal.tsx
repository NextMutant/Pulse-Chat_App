import React, { useState, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { userService } from '../../services';
import { Avatar } from '../ui';
import { X, Search, Users, Plus, Check } from 'lucide-react';
import { cn } from '../../utils';
import type { User } from '../../types';

interface CreateGroupModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({ isOpen, onClose }) => {
    const { createGroup, setActiveConversation } = useChat();
    const [groupName, setGroupName] = useState('');
    const [search, setSearch] = useState('');
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
    const [isCreating, setIsCreating] = useState(false);
    const [isLoadingUsers, setIsLoadingUsers] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setGroupName('');
            setSearch('');
            setSelectedUsers([]);
            loadUsers();
        }
    }, [isOpen]);

    const loadUsers = async () => {
        setIsLoadingUsers(true);
        try {
            const response = await userService.getAllUsers();
            setAllUsers(response.users);
        } catch (error) {
            console.error('Failed to load users:', error);
        } finally {
            setIsLoadingUsers(false);
        }
    };

    const filteredUsers = allUsers.filter(u =>
        u.displayName.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())
    );

    const toggleUser = (user: User) => {
        setSelectedUsers(prev => {
            const exists = prev.find(u => u._id === user._id);
            if (exists) {
                return prev.filter(u => u._id !== user._id);
            }
            return [...prev, user];
        });
    };

    const handleCreate = async () => {
        if (!groupName.trim() || selectedUsers.length < 1) return;
        setIsCreating(true);
        try {
            const conversation = await createGroup(
                groupName.trim(),
                selectedUsers.map(u => u._id)
            );
            setActiveConversation(conversation);
            onClose();
        } catch (error) {
            console.error('Failed to create group:', error);
        } finally {
            setIsCreating(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center animate-fade-in">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-md mx-4 glass rounded-2xl shadow-2xl shadow-black/40 animate-scale-in overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-white/[0.06]">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center">
                            <Users className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="font-semibold text-white">New Group</h2>
                            <p className="text-[11px] text-slate-500">Add members to create a group</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-slate-500 hover:text-white hover:bg-white/[0.06] rounded-xl transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Group Name */}
                <div className="p-5 pb-3">
                    <input
                        type="text"
                        value={groupName}
                        onChange={(e) => setGroupName(e.target.value)}
                        placeholder="Group name..."
                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/[0.08] rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500/30 focus:bg-white/[0.05] transition-all text-sm"
                        autoFocus
                    />
                </div>

                {/* Selected Members */}
                {selectedUsers.length > 0 && (
                    <div className="px-5 pb-3">
                        <div className="flex flex-wrap gap-2">
                            {selectedUsers.map(u => (
                                <div key={u._id} className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-500/15 border border-indigo-500/20 rounded-lg text-xs text-indigo-300">
                                    <span>{u.displayName}</span>
                                    <button onClick={() => toggleUser(u)} className="hover:text-white">
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Search */}
                <div className="px-5 pb-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search users..."
                            className="w-full pl-10 pr-4 py-2.5 bg-white/[0.03] border border-white/[0.08] rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500/30 transition-all text-sm"
                        />
                    </div>
                </div>

                {/* User List */}
                <div className="max-h-60 overflow-y-auto px-3 pb-3">
                    {isLoadingUsers ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <p className="text-center text-slate-600 text-sm py-6">No users found</p>
                    ) : (
                        filteredUsers.map(u => {
                            const isSelected = selectedUsers.some(s => s._id === u._id);
                            return (
                                <button
                                    key={u._id}
                                    onClick={() => toggleUser(u)}
                                    className={cn(
                                        'w-full flex items-center gap-3 p-2.5 rounded-xl transition-all',
                                        isSelected ? 'bg-indigo-500/10' : 'hover:bg-white/[0.04]'
                                    )}
                                >
                                    <Avatar src={u.avatar} name={u.displayName} size="sm" />
                                    <div className="flex-1 text-left min-w-0">
                                        <p className="text-sm font-medium text-slate-200 truncate">{u.displayName}</p>
                                        <p className="text-[11px] text-slate-600 truncate">{u.email}</p>
                                    </div>
                                    <div className={cn(
                                        'w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all',
                                        isSelected
                                            ? 'bg-indigo-600 border-indigo-600'
                                            : 'border-white/[0.15]'
                                    )}>
                                        {isSelected && <Check className="w-3 h-3 text-white" />}
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>

                {/* Create Button */}
                <div className="p-5 pt-3 border-t border-white/[0.06]">
                    <button
                        onClick={handleCreate}
                        disabled={!groupName.trim() || selectedUsers.length < 1 || isCreating}
                        className={cn(
                            'w-full py-3 rounded-xl text-sm font-medium transition-all',
                            groupName.trim() && selectedUsers.length >= 1
                                ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white hover:shadow-lg hover:shadow-indigo-500/20 active:scale-[0.98]'
                                : 'bg-white/[0.04] text-slate-600 cursor-not-allowed'
                        )}
                    >
                        {isCreating ? (
                            <span className="flex items-center justify-center gap-2">
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Creating...
                            </span>
                        ) : (
                            `Create Group${selectedUsers.length > 0 ? ` (${selectedUsers.length + 1} members)` : ''}`
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};
