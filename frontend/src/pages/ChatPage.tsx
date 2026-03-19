import React, { useState, useEffect } from 'react';
import { ConversationList, ChatWindow, UserSearch } from '../components/chat';
import { CreateGroupModal } from '../components/chat/CreateGroupModal';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { useTheme } from '../context/ThemeContext';
import { useNotifications } from '../hooks/useNotifications';
import { Avatar } from '../components/ui';
import { LogOut, Settings, Menu, X, MessageCircle, Users, Sun, Moon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../utils';

export const ChatPage: React.FC = () => {
    const { user, logout } = useAuth();
    const { setActiveConversation } = useChat();
    const { theme, toggleTheme } = useTheme();
    const { isSupported, isSubscribed, subscribe } = useNotifications();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [showGroupModal, setShowGroupModal] = useState(false);
    const navigate = useNavigate();

    // Auto-subscribe to push notifications
    useEffect(() => {
        if (isSupported && !isSubscribed) {
            subscribe();
        }
    }, [isSupported, isSubscribed, subscribe]);

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const handleSelectConversation = () => {
        setIsMobileMenuOpen(false);
    };

    return (
        <div className="h-screen flex overflow-hidden noise">
            {/* Mesh background */}
            <div className="mesh-bg" />

            {/* Mobile overlay */}
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden animate-fade-in"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={cn(
                'relative z-50 flex flex-col w-[340px] border-r border-white/[0.06]',
                'bg-[#0a0e1a]/90 backdrop-blur-xl',
                'fixed inset-y-0 left-0 lg:static',
                'transition-transform duration-300 ease-out',
                isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            )}>
                {/* Sidebar Header */}
                <div className="px-5 pt-5 pb-4">
                    <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center">
                                <MessageCircle className="w-4 h-4 text-white" />
                            </div>
                            <h1 className="text-lg font-bold gradient-text tracking-tight">Pulse</h1>
                        </div>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setShowGroupModal(true)}
                                className="p-2 text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/[0.08] rounded-xl transition-colors"
                                title="New Group"
                            >
                                <Users className="w-5 h-5" />
                            </button>
                            <button
                                onClick={toggleTheme}
                                className="p-2 text-slate-500 hover:text-amber-400 hover:bg-amber-500/[0.08] rounded-xl transition-colors"
                                title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                            >
                                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                            </button>
                            <button
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="p-2 text-slate-500 hover:text-white hover:bg-white/[0.06] rounded-xl transition-colors lg:hidden"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                    <UserSearch onSelect={handleSelectConversation} />
                </div>

                {/* Conversations List */}
                <div className="flex-1 overflow-y-auto px-3 pb-2">
                    <div className="mb-3 px-2">
                        <h2 className="text-[11px] font-semibold text-slate-600 uppercase tracking-[0.15em]">
                            Messages
                        </h2>
                    </div>
                    <ConversationList onSelectConversation={handleSelectConversation} />
                </div>

                {/* User Profile */}
                <div className="p-4 border-t border-white/[0.06]">
                    <div className="flex items-center justify-between">
                        <button
                            onClick={() => navigate('/profile')}
                            className="flex items-center gap-3 flex-1 p-2 rounded-xl hover:bg-white/[0.04] transition-all duration-200 group"
                        >
                            <Avatar
                                src={user?.avatar}
                                name={user?.displayName || 'User'}
                                size="md"
                                isOnline
                                showStatus
                            />
                            <div className="text-left min-w-0">
                                <p className="font-medium text-sm text-slate-200 truncate group-hover:text-white transition-colors">{user?.displayName}</p>
                                <p className="text-[11px] text-slate-600 truncate">{user?.status || 'Available'}</p>
                            </div>
                        </button>
                        <div className="flex items-center gap-0.5">
                            <button
                                onClick={() => navigate('/profile')}
                                className="p-2 text-slate-600 hover:text-slate-300 hover:bg-white/[0.06] rounded-xl transition-all duration-200"
                            >
                                <Settings className="w-4.5 h-4.5" />
                            </button>
                            <button
                                onClick={handleLogout}
                                className="p-2 text-slate-600 hover:text-red-400 hover:bg-red-500/[0.08] rounded-xl transition-all duration-200"
                            >
                                <LogOut className="w-4.5 h-4.5" />
                            </button>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main Chat Area */}
            <main className="relative flex-1 flex flex-col min-h-0 min-w-0">
                {/* Mobile Header */}
                <div className="lg:hidden flex items-center gap-3 p-4 border-b border-white/[0.06] bg-[#0a0e1a]/80 backdrop-blur-xl relative z-10">
                    <button
                        onClick={() => setIsMobileMenuOpen(true)}
                        className="p-2 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-xl transition-colors"
                    >
                        <Menu className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-md bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center">
                            <MessageCircle className="w-3 h-3 text-white" />
                        </div>
                        <h1 className="font-bold text-sm gradient-text">Pulse</h1>
                    </div>
                </div>

                <ChatWindow
                    onBack={() => {
                        setActiveConversation(null);
                        setIsMobileMenuOpen(true);
                    }}
                    isMobile={typeof window !== 'undefined' && window.innerWidth < 1024}
                />
            </main>

            {/* Create Group Modal */}
            <CreateGroupModal
                isOpen={showGroupModal}
                onClose={() => setShowGroupModal(false)}
            />
        </div>
    );
};
