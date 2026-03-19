import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { userService, uploadService } from '../services';
import { Avatar, Button, Input } from '../components/ui';
import { ArrowLeft, Save, Camera, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '../utils';

export const ProfilePage: React.FC = () => {
    const { user, updateUser } = useAuth();
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(false);
    const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [formData, setFormData] = useState({
        displayName: user?.displayName || '',
        bio: user?.bio || '',
        status: user?.status || '',
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value,
        }));
    };

    const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error('Please select an image file');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image must be under 5MB');
            return;
        }

        setIsUploadingAvatar(true);
        try {
            const result = await uploadService.uploadAvatar(file);
            updateUser({ avatar: result.url });
            toast.success('Avatar updated!');
        } catch (error) {
            console.error('Avatar upload failed:', error);
            toast.error('Failed to upload avatar');
        } finally {
            setIsUploadingAvatar(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const response = await userService.updateProfile(formData);
            updateUser(response.user);
            toast.success('Profile updated successfully');
        } catch (error) {
            console.error('Update failed:', error);
            toast.error('Failed to update profile');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen relative noise">
            <div className="mesh-bg" />

            {/* Header */}
            <div className="sticky top-0 z-10 border-b border-white/[0.06] bg-[#0a0e1a]/80 backdrop-blur-xl">
                <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
                    <button
                        onClick={() => navigate('/')}
                        className="p-2 text-slate-500 hover:text-white hover:bg-white/[0.06] rounded-xl transition-all duration-200"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-lg font-semibold text-white tracking-tight">Profile Settings</h1>
                </div>
            </div>

            <div className="relative z-10 max-w-2xl mx-auto p-6">
                {/* Avatar Section */}
                <div className="glass rounded-3xl p-8 mb-6 gradient-border animate-slide-up">
                    <div className="flex flex-col items-center">
                        {/* Avatar with upload overlay */}
                        <div className="relative group">
                            <Avatar
                                src={user?.avatar}
                                name={user?.displayName || 'User'}
                                size="xl"
                                className="w-28 h-28 text-2xl"
                            />
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isUploadingAvatar}
                                className={cn(
                                    'absolute inset-0 rounded-full flex items-center justify-center transition-all duration-200',
                                    'bg-black/0 group-hover:bg-black/50 cursor-pointer',
                                    isUploadingAvatar && 'bg-black/50'
                                )}
                            >
                                {isUploadingAvatar ? (
                                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                                ) : (
                                    <Camera className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                )}
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/gif,image/webp"
                                className="hidden"
                                onChange={handleAvatarUpload}
                            />
                        </div>
                        <h2 className="mt-4 text-lg font-semibold text-white">{user?.displayName}</h2>
                        <p className="text-sm text-slate-500">{user?.email}</p>
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploadingAvatar}
                            className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 transition-colors font-medium"
                        >
                            {isUploadingAvatar ? 'Uploading...' : 'Change Avatar'}
                        </button>
                    </div>
                </div>

                {/* Profile Form */}
                <form onSubmit={handleSubmit} className="glass rounded-3xl p-8 gradient-border animate-slide-up" style={{ animationDelay: '100ms' }}>
                    <div className="space-y-6">
                        {/* Display Name */}
                        <div>
                            <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">
                                Display Name
                            </label>
                            <Input
                                name="displayName"
                                value={formData.displayName}
                                onChange={handleChange}
                                placeholder="Your name"
                                maxLength={50}
                            />
                        </div>

                        {/* Email (read-only) */}
                        <div>
                            <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">
                                Email
                            </label>
                            <Input
                                value={user?.email}
                                disabled
                                className="opacity-50 cursor-not-allowed"
                            />
                            <p className="mt-1.5 text-[11px] text-slate-600">Managed by Google account</p>
                        </div>

                        {/* Status */}
                        <div>
                            <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">
                                Status
                            </label>
                            <Input
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                placeholder="What's on your mind?"
                                maxLength={100}
                            />
                        </div>

                        {/* Bio */}
                        <div>
                            <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">
                                Bio
                            </label>
                            <textarea
                                name="bio"
                                value={formData.bio}
                                onChange={handleChange}
                                placeholder="Tell us about yourself..."
                                rows={4}
                                maxLength={200}
                                className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-slate-200 placeholder-slate-600 text-sm focus:outline-none focus:bg-white/[0.06] focus:border-indigo-500/40 focus:shadow-[0_0_0_3px_rgba(99,102,241,0.1)] transition-all duration-200 resize-none"
                            />
                            <p className="mt-1.5 text-[11px] text-slate-600">
                                {formData.bio.length}/200
                            </p>
                        </div>
                    </div>

                    {/* Submit Button */}
                    <div className="mt-8 flex justify-end gap-3">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => navigate('/')}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            isLoading={isLoading}
                            leftIcon={<Save className="w-4 h-4" />}
                        >
                            Save Changes
                        </Button>
                    </div>
                </form>

                {/* Account Info */}
                <div className="mt-6 glass rounded-3xl p-8 gradient-border animate-slide-up" style={{ animationDelay: '200ms' }}>
                    <h2 className="text-sm font-semibold text-white mb-4 uppercase tracking-wider">Account</h2>
                    <div className="space-y-4 text-sm">
                        <div className="flex justify-between items-center">
                            <span className="text-slate-500">Provider</span>
                            <span className="text-slate-300 flex items-center gap-2">
                                <svg className="w-4 h-4" viewBox="0 0 24 24">
                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                </svg>
                                Google
                            </span>
                        </div>
                        <div className="h-px bg-white/[0.04]" />
                        <div className="flex justify-between items-center">
                            <span className="text-slate-500">Member since</span>
                            <span className="text-slate-300">
                                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'N/A'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
