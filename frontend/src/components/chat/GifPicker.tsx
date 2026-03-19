import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, X, TrendingUp, Loader2 } from 'lucide-react';

const TENOR_API_KEY = 'AIzaSyAyimkuYQYF_FXVALexPuGQctUWRURdCYQ';
const TENOR_BASE = 'https://tenor.googleapis.com/v2';

interface TenorGif {
    id: string;
    media_formats: {
        gif: { url: string; dims: [number, number] };
        tinygif: { url: string; dims: [number, number] };
        nanogif: { url: string; dims: [number, number] };
    };
    content_description: string;
}

interface GifPickerProps {
    onSelect: (gifUrl: string) => void;
    onClose: () => void;
}

export const GifPicker: React.FC<GifPickerProps> = ({ onSelect, onClose }) => {
    const [query, setQuery] = useState('');
    const [gifs, setGifs] = useState<TenorGif[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Load trending on mount
    useEffect(() => {
        loadTrending();
        inputRef.current?.focus();
    }, []);

    const loadTrending = async () => {
        setIsLoading(true);
        try {
            const res = await fetch(
                `${TENOR_BASE}/featured?key=${TENOR_API_KEY}&client_key=chatapp&limit=30&media_filter=gif,tinygif,nanogif`
            );
            const data = await res.json();
            setGifs(data.results || []);
        } catch (err) {
            console.error('Failed to load trending GIFs:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const searchGifs = useCallback(async (searchQuery: string) => {
        if (!searchQuery.trim()) {
            loadTrending();
            setHasSearched(false);
            return;
        }
        setIsLoading(true);
        setHasSearched(true);
        try {
            const res = await fetch(
                `${TENOR_BASE}/search?key=${TENOR_API_KEY}&client_key=chatapp&q=${encodeURIComponent(searchQuery)}&limit=30&media_filter=gif,tinygif,nanogif`
            );
            const data = await res.json();
            setGifs(data.results || []);
        } catch (err) {
            console.error('Failed to search GIFs:', err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setQuery(value);

        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            searchGifs(value);
        }, 400);
    };

    const handleSelect = (gif: TenorGif) => {
        // Use tinygif for smaller file size (still animated)
        const url = gif.media_formats.gif?.url || gif.media_formats.tinygif?.url;
        if (url) {
            onSelect(url);
        }
    };

    return (
        <div className="bg-[#0a0e1a]/95 backdrop-blur-xl rounded-2xl border border-white/[0.06] overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-2 p-3 border-b border-white/[0.06]">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={handleInputChange}
                        placeholder="Search GIFs..."
                        className="w-full pl-9 pr-3 py-2 text-sm bg-white/[0.04] border border-white/[0.06] rounded-xl text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500/30"
                    />
                </div>
                <button
                    onClick={onClose}
                    className="p-2 text-slate-600 hover:text-white hover:bg-white/[0.06] rounded-xl transition-colors shrink-0"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            {/* Label */}
            <div className="px-3 pt-2 pb-1 flex items-center gap-1.5">
                <TrendingUp className="w-3 h-3 text-slate-600" />
                <span className="text-[10px] text-slate-600 font-medium uppercase tracking-wider">
                    {hasSearched ? `Results for "${query}"` : 'Trending'}
                </span>
            </div>

            {/* GIF Grid */}
            <div className="h-[500px] overflow-y-auto p-2">
                {isLoading ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
                    </div>
                ) : gifs.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                        <p className="text-xs text-slate-600">No GIFs found</p>
                    </div>
                ) : (
                    <div className="columns-3 gap-1.5">
                        {gifs.map((gif) => {
                            const preview = gif.media_formats.nanogif || gif.media_formats.tinygif;
                            return (
                                <button
                                    key={gif.id}
                                    onClick={() => handleSelect(gif)}
                                    className="mb-1.5 w-full rounded-lg overflow-hidden hover:opacity-80 hover:ring-2 hover:ring-indigo-500/40 transition-all break-inside-avoid"
                                    title={gif.content_description}
                                >
                                    <img
                                        src={preview?.url}
                                        alt={gif.content_description}
                                        className="w-full object-cover"
                                        loading="lazy"
                                    />
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Tenor attribution */}
            <div className="px-3 py-1.5 border-t border-white/[0.06] text-right">
                <span className="text-[9px] text-slate-700">Powered by Tenor</span>
            </div>
        </div>
    );
};
