import React, { useState, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { chatService } from '../../services';
import { Avatar } from '../ui';
import { ImageLightbox } from '../ui/ImageLightbox';
import { X, ExternalLink, Image as ImageIcon, Link2, Users, Shield, Clock } from 'lucide-react';
import { formatRelativeTime, cn } from '../../utils';
import type { User, Conversation } from '../../types';

type Tab = 'media' | 'links';

interface ContactInfoPanelProps {
    conversation: Conversation;
    currentUserId: string;
    isOnline: boolean;
    onClose: () => void;
}

export const ContactInfoPanel: React.FC<ContactInfoPanelProps> = ({
    conversation,
    currentUserId,
    isOnline,
    onClose,
}) => {
    const isGroup = conversation.type === 'group';
    const otherParticipant = !isGroup
        ? conversation.participants.find(p => p._id !== currentUserId)
        : null;

    const [tab, setTab] = useState<Tab>('media');
    const [images, setImages] = useState<any[]>([]);
    const [links, setLinks] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            setIsLoading(true);
            try {
                const response = await chatService.getSharedMedia(conversation._id);
                setImages(response.images || []);
                setLinks(response.links || []);
            } catch (err) {
                console.error('Failed to load shared media:', err);
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, [conversation._id]);

    return (
        <>
            <div className="w-[340px] shrink-0 border-l border-white/[0.06] bg-[#0a0e1a]/95 backdrop-blur-xl flex flex-col h-full overflow-hidden animate-slide-in-right">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06] shrink-0">
                    <h2 className="text-sm font-semibold text-white">
                        {isGroup ? 'Group Info' : 'Contact Info'}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-500 hover:text-white hover:bg-white/[0.06] rounded-xl transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto min-h-0">
                    {/* Profile Section */}
                    <div className="flex flex-col items-center py-8 px-5">
                        {isGroup ? (
                            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center mb-4 ring-4 ring-white/[0.04]">
                                <Users className="w-10 h-10 text-white" />
                            </div>
                        ) : (
                            <div className="relative mb-4">
                                <img
                                    src={otherParticipant?.avatar}
                                    alt={otherParticipant?.displayName}
                                    className="w-24 h-24 rounded-full object-cover ring-4 ring-white/[0.04]"
                                />
                                {isOnline && (
                                    <div className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#0a0e1a]" />
                                )}
                            </div>
                        )}
                        <h3 className="text-lg font-semibold text-white tracking-tight">
                            {isGroup ? conversation.name : otherParticipant?.displayName}
                        </h3>
                        {!isGroup && (
                            <p className="text-xs text-slate-500 mt-0.5">
                                {isOnline ? (
                                    <span className="text-emerald-400">Online</span>
                                ) : (
                                    `Last seen ${formatRelativeTime(otherParticipant?.lastSeen || '')}`
                                )}
                            </p>
                        )}
                        {isGroup && (
                            <p className="text-xs text-slate-500 mt-0.5">
                                {conversation.participants.length} members
                            </p>
                        )}
                    </div>

                    {/* Bio / About */}
                    {!isGroup && otherParticipant && (
                        <div className="px-5 pb-5">
                            <div className="glass rounded-2xl p-4">
                                {otherParticipant.status && (
                                    <div className="mb-3">
                                        <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Status</p>
                                        <p className="text-sm text-slate-300">{otherParticipant.status}</p>
                                    </div>
                                )}
                                {otherParticipant.bio && (
                                    <div className={otherParticipant.status ? 'pt-3 border-t border-white/[0.06]' : ''}>
                                        <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Bio</p>
                                        <p className="text-sm text-slate-400 leading-relaxed">{otherParticipant.bio}</p>
                                    </div>
                                )}
                                {otherParticipant.email && (
                                    <div className={otherParticipant.bio || otherParticipant.status ? 'pt-3 mt-3 border-t border-white/[0.06]' : ''}>
                                        <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Email</p>
                                        <p className="text-sm text-indigo-400">{otherParticipant.email}</p>
                                    </div>
                                )}
                                {!otherParticipant.bio && !otherParticipant.status && !otherParticipant.email && (
                                    <p className="text-sm text-slate-600 italic">No info available</p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Group members */}
                    {isGroup && (
                        <div className="px-5 pb-5">
                            <div className="glass rounded-2xl p-4">
                                <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-3">Members</p>
                                <div className="space-y-2">
                                    {conversation.participants.map((p: User) => (
                                        <div key={p._id} className="flex items-center gap-2.5">
                                            <img
                                                src={p.avatar}
                                                alt={p.displayName}
                                                className="w-8 h-8 rounded-full object-cover"
                                            />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-medium text-slate-300 truncate">
                                                    {p.displayName}
                                                    {p._id === currentUserId && (
                                                        <span className="text-slate-600 ml-1">· You</span>
                                                    )}
                                                </p>
                                            </div>
                                            {conversation.admin === p._id && (
                                                <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20">
                                                    <Shield className="w-2.5 h-2.5 text-indigo-400" />
                                                    <span className="text-[9px] font-medium text-indigo-400">Admin</span>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Tabs: Media / Links */}
                    <div className="px-5">
                        <div className="flex gap-1 p-1 bg-white/[0.03] rounded-xl mb-4">
                            <button
                                onClick={() => setTab('media')}
                                className={cn(
                                    'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all',
                                    tab === 'media'
                                        ? 'bg-indigo-500/15 text-indigo-400 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-400'
                                )}
                            >
                                <ImageIcon className="w-3.5 h-3.5" />
                                Media ({images.length})
                            </button>
                            <button
                                onClick={() => setTab('links')}
                                className={cn(
                                    'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all',
                                    tab === 'links'
                                        ? 'bg-indigo-500/15 text-indigo-400 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-400'
                                )}
                            >
                                <Link2 className="w-3.5 h-3.5" />
                                Links ({links.length})
                            </button>
                        </div>
                    </div>

                    {/* Tab Content */}
                    <div className="px-5 pb-6">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-10">
                                <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                            </div>
                        ) : tab === 'media' ? (
                            images.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-10">
                                    <div className="w-12 h-12 rounded-2xl bg-white/[0.03] flex items-center justify-center mb-3">
                                        <ImageIcon className="w-5 h-5 text-slate-700" />
                                    </div>
                                    <p className="text-xs text-slate-600">No shared media yet</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-3 gap-1.5">
                                    {images.map((img, i) => (
                                        <button
                                            key={img._id || i}
                                            onClick={() => setLightboxSrc(img.attachments?.[0]?.url)}
                                            className="aspect-square rounded-xl overflow-hidden hover:opacity-80 transition-opacity group"
                                        >
                                            <img
                                                src={img.attachments?.[0]?.url}
                                                alt="Shared"
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                loading="lazy"
                                            />
                                        </button>
                                    ))}
                                </div>
                            )
                        ) : (
                            links.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-10">
                                    <div className="w-12 h-12 rounded-2xl bg-white/[0.03] flex items-center justify-center mb-3">
                                        <Link2 className="w-5 h-5 text-slate-700" />
                                    </div>
                                    <p className="text-xs text-slate-600">No shared links yet</p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {links.map((link, i) => (
                                        <a
                                            key={link._id || i}
                                            href={link.linkPreview?.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-all group"
                                        >
                                            {link.linkPreview?.image ? (
                                                <img
                                                    src={link.linkPreview.image}
                                                    alt=""
                                                    className="w-12 h-12 rounded-lg object-cover shrink-0"
                                                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                                />
                                            ) : (
                                                <div className="w-12 h-12 rounded-lg bg-white/[0.04] flex items-center justify-center shrink-0">
                                                    <Link2 className="w-5 h-5 text-slate-700" />
                                                </div>
                                            )}
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-medium text-slate-300 truncate group-hover:text-white transition-colors">
                                                    {link.linkPreview?.title || link.linkPreview?.url}
                                                </p>
                                                <div className="flex items-center gap-1 mt-1">
                                                    <span className="text-[10px] text-indigo-400 truncate">{link.linkPreview?.domain}</span>
                                                    <ExternalLink className="w-2.5 h-2.5 text-slate-700 shrink-0" />
                                                </div>
                                                <div className="flex items-center gap-1 mt-1">
                                                    <Clock className="w-2.5 h-2.5 text-slate-700" />
                                                    <span className="text-[10px] text-slate-700">
                                                        {formatRelativeTime(link.createdAt)}
                                                    </span>
                                                </div>
                                            </div>
                                        </a>
                                    ))}
                                </div>
                            )
                        )}
                    </div>
                </div>
            </div>

            {lightboxSrc && (
                <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
            )}
        </>
    );
};
