import React from 'react';
import type { LinkPreview } from '../../types';
import { ExternalLink } from 'lucide-react';

interface LinkPreviewCardProps {
    preview: LinkPreview;
}

export const LinkPreviewCard: React.FC<LinkPreviewCardProps> = ({ preview }) => {
    return (
        <a
            href={preview.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block mt-2 rounded-xl overflow-hidden border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] transition-all group/link"
        >
            {preview.image && (
                <div className="w-full h-32 overflow-hidden">
                    <img
                        src={preview.image}
                        alt={preview.title || ''}
                        className="w-full h-full object-cover group-hover/link:scale-105 transition-transform duration-300"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                </div>
            )}
            <div className="p-3">
                <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[10px] text-indigo-400 font-medium uppercase tracking-wider truncate">
                        {preview.domain}
                    </span>
                    <ExternalLink className="w-3 h-3 text-slate-600" />
                </div>
                {preview.title && (
                    <p className="text-sm font-medium text-slate-200 line-clamp-2 leading-snug">
                        {preview.title}
                    </p>
                )}
                {preview.description && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {preview.description}
                    </p>
                )}
            </div>
        </a>
    );
};
