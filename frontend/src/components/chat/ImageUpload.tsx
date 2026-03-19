import React, { useState, useRef, useCallback } from 'react';
import { uploadService } from '../../services';
import { X, ImagePlus, Loader2 } from 'lucide-react';
import { cn } from '../../utils';

interface ImageUploadProps {
    onImageUploaded: (url: string, filename: string, mimetype: string, size: number) => void;
    onClose: () => void;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({ onImageUploaded, onClose }) => {
    const [preview, setPreview] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFile = useCallback((file: File) => {
        if (!file.type.startsWith('image/')) return;
        if (file.size > 10 * 1024 * 1024) {
            alert('Image must be under 10MB');
            return;
        }
        setSelectedFile(file);
        const reader = new FileReader();
        reader.onload = (e) => setPreview(e.target?.result as string);
        reader.readAsDataURL(file);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
    }, [handleFile]);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => setIsDragging(false);

    const handleUploadAndSend = async () => {
        if (!selectedFile) return;
        setIsUploading(true);
        setUploadProgress(10);

        try {
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => Math.min(prev + 15, 85));
            }, 200);

            const result = await uploadService.uploadChatImage(selectedFile);
            clearInterval(progressInterval);
            setUploadProgress(100);

            onImageUploaded(result.url, result.filename, result.mimetype, result.size);
        } catch (error) {
            console.error('Upload failed:', error);
            alert('Failed to upload image');
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="glass rounded-2xl p-4 animate-slide-up shadow-xl shadow-black/20">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-slate-300">Send Image</h3>
                <button
                    onClick={onClose}
                    className="p-1 text-slate-500 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            {!preview ? (
                /* Drop zone */
                <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={cn(
                        'border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200',
                        isDragging
                            ? 'border-indigo-500/50 bg-indigo-500/[0.06]'
                            : 'border-white/[0.08] hover:border-indigo-500/30 hover:bg-white/[0.02]'
                    )}
                >
                    <ImagePlus className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                    <p className="text-sm text-slate-400">
                        Drop an image here or <span className="text-indigo-400">browse</span>
                    </p>
                    <p className="text-[11px] text-slate-600 mt-1">JPG, PNG, GIF, WebP — Max 10MB</p>
                </div>
            ) : (
                /* Preview */
                <div className="space-y-3">
                    <div className="relative rounded-xl overflow-hidden bg-black/20">
                        <img
                            src={preview}
                            alt="Preview"
                            className="w-full max-h-48 object-contain"
                        />
                        {isUploading && (
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                <div className="text-center">
                                    <Loader2 className="w-6 h-6 text-indigo-400 animate-spin mx-auto mb-2" />
                                    <div className="w-32 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full transition-all duration-300"
                                            style={{ width: `${uploadProgress}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() => { setPreview(null); setSelectedFile(null); }}
                            disabled={isUploading}
                            className="flex-1 px-4 py-2 text-sm text-slate-400 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] rounded-xl transition-colors disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleUploadAndSend}
                            disabled={isUploading}
                            className="flex-1 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-indigo-600 to-indigo-700 rounded-xl hover:shadow-lg hover:shadow-indigo-500/20 transition-all disabled:opacity-50 active:scale-[0.97]"
                        >
                            {isUploading ? 'Uploading...' : 'Send Image'}
                        </button>
                    </div>
                </div>
            )}

            <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFile(file);
                }}
            />
        </div>
    );
};
