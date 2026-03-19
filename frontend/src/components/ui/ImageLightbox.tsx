import React, { useEffect } from 'react';
import { X, Download } from 'lucide-react';

interface ImageLightboxProps {
    src: string;
    alt?: string;
    onClose: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({ src, alt = 'Image', onClose }) => {
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleEscape);
        // Prevent body scroll
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = '';
        };
    }, [onClose]);

    const handleDownload = () => {
        const link = document.createElement('a');
        link.href = src;
        link.target = '_blank';
        link.download = alt;
        link.click();
    };

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center animate-fade-in"
            onClick={onClose}
        >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" />

            {/* Controls */}
            <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
                <button
                    onClick={(e) => { e.stopPropagation(); handleDownload(); }}
                    className="p-2.5 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
                >
                    <Download className="w-5 h-5" />
                </button>
                <button
                    onClick={onClose}
                    className="p-2.5 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Image */}
            <img
                src={src}
                alt={alt}
                className="relative z-10 max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            />
        </div>
    );
};
