import React from 'react';
import { Button } from '../components/ui';
import { MessageCircle, Zap, Shield, Bell } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const LoginPage: React.FC = () => {
    const handleGoogleLogin = () => {
        window.location.href = `${API_URL}/auth/google`;
    };

    return (
        <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-4 noise">
            {/* Animated mesh background */}
            <div className="mesh-bg" />

            {/* Extra floating orbs */}
            <div className="absolute top-1/3 left-1/2 w-[500px] h-[500px] rounded-full opacity-[0.07] bg-purple-500 blur-[120px] animate-float" />
            <div className="absolute bottom-1/4 left-1/4 w-[400px] h-[400px] rounded-full opacity-[0.05] bg-cyan-400 blur-[100px] animate-float" style={{ animationDelay: '3s' }} />

            <div className="relative z-10 w-full max-w-md animate-slide-up">
                {/* Logo */}
                <div className="text-center mb-10">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-cyan-500 shadow-lg glow-indigo mb-5 animate-float" style={{ animationDuration: '4s' }}>
                        <MessageCircle className="w-10 h-10 text-white" />
                    </div>
                    <h1 className="text-4xl font-bold gradient-text mb-2 tracking-tight">Pulse</h1>
                    <p className="text-slate-500 text-sm tracking-wide">Real-time messaging, reimagined</p>
                </div>

                {/* Login Card */}
                <div className="glass rounded-3xl p-8 shadow-2xl shadow-black/20 gradient-border">
                    <h2 className="text-lg font-semibold text-white text-center mb-2">
                        Welcome Back
                    </h2>
                    <p className="text-sm text-slate-500 text-center mb-8">
                        Sign in to continue your conversations
                    </p>

                    <Button
                        onClick={handleGoogleLogin}
                        variant="secondary"
                        size="lg"
                        className="w-full justify-center gap-3 py-3.5 hover:bg-white/[0.08] hover:border-indigo-500/30"
                    >
                        <svg className="w-5 h-5" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        Continue with Google
                    </Button>

                    <div className="mt-6 text-center">
                        <p className="text-xs text-slate-600">
                            By continuing, you agree to our{' '}
                            <a href="#" className="text-indigo-400/80 hover:text-indigo-300 transition-colors">
                                Terms of Service
                            </a>{' '}
                            and{' '}
                            <a href="#" className="text-indigo-400/80 hover:text-indigo-300 transition-colors">
                                Privacy Policy
                            </a>
                        </p>
                    </div>
                </div>

                {/* Feature Pills */}
                <div className="mt-8 grid grid-cols-3 gap-3 text-center">
                    {[
                        { icon: <Zap className="w-5 h-5 text-amber-400" />, label: 'Lightning Fast' },
                        { icon: <Bell className="w-5 h-5 text-indigo-400" />, label: 'Smart Alerts' },
                        { icon: <Shield className="w-5 h-5 text-emerald-400" />, label: 'End-to-End' },
                    ].map((feature, i) => (
                        <div
                            key={feature.label}
                            className="glass-subtle rounded-2xl p-4 group hover:bg-white/[0.04] transition-all duration-300 animate-slide-up"
                            style={{ animationDelay: `${(i + 1) * 100}ms` }}
                        >
                            <div className="flex justify-center mb-2.5 group-hover:scale-110 transition-transform duration-300">
                                {feature.icon}
                            </div>
                            <span className="text-[11px] text-slate-500 font-medium tracking-wide">{feature.label}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
