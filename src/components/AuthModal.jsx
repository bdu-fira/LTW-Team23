import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../api/api';

const GOOGLE_CLIENT_ID = '40133020891-gd4k2h19ivdcn2jil06hl11722d5o1cb.apps.googleusercontent.com';

// ========== FLOATING LABEL INPUT (SCRUM-68) ==========
const FloatingInput = ({ name, type = 'text', label, icon, value, onChange, error, onValidate, autoComplete }) => {
    const [focused, setFocused] = useState(false);
    const [showPwd, setShowPwd] = useState(false);
    const isPwd = type === 'password';
    const inputType = isPwd ? (showPwd ? 'text' : 'password') : type;
    const active = focused || (value && value.length > 0);

    return (
        <div className="relative">
            <div className={`relative rounded-2xl transition-all duration-200 ${error ? 'ring-2 ring-red-400' : focused ? 'ring-2 ring-indigo-400' : ''}`}
                style={{ background: 'rgba(255,255,255,0.07)', border: `1.5px solid ${error ? '#f87171' : focused ? '#818cf8' : 'rgba(255,255,255,0.12)'}` }}>
                {icon && (
                    <i className={`fas ${icon} absolute left-4 text-sm transition-colors duration-200`}
                        style={{ top: '50%', transform: 'translateY(-50%)', color: focused ? '#818cf8' : 'rgba(255,255,255,0.35)' }} />
                )}
                <style>{`
                    .auth-input:-webkit-autofill {
                        -webkit-text-fill-color: white !important;
                        -webkit-box-shadow: 0 0 0px 1000px transparent inset !important;
                        transition: background-color 5000s ease-in-out 0s;
                    }
                    .auth-input:focus ~ .auth-label,
                    .auth-input:not(:placeholder-shown) ~ .auth-label,
                    .auth-input:-webkit-autofill ~ .auth-label {
                        top: 0.45rem !important;
                        transform: none !important;
                        font-size: 0.6rem !important;
                        letter-spacing: 0.05em !important;
                    }
                    .auth-input:focus ~ .auth-label {
                        color: #818cf8 !important;
                    }
                    .auth-input { padding-top: 1.5rem !important; padding-bottom: 0.5rem !important; }
                    .auth-label { top: 50%; transform: translateY(-50%); font-size: 0.875rem; letter-spacing: 0; z-index: 10; }
                `}</style>
                <input
                    name={name}
                    type={inputType}
                    autoComplete={autoComplete}
                    value={value}
                    onChange={onChange}
                    onFocus={() => setFocused(true)}
                    onBlur={() => { setFocused(false); if (onValidate) onValidate(value); }}
                    placeholder=" "
                    className="auth-input w-full bg-transparent outline-none text-white text-sm"
                    style={{
                        paddingLeft: icon ? '2.75rem' : '1rem',
                        paddingRight: isPwd ? '3rem' : '1rem',
                        caretColor: '#818cf8',
                    }}
                />
                {/* SCRUM-68: Floating Label */}
                <label className="auth-label absolute pointer-events-none transition-all duration-200 font-medium"
                    style={{
                        left: icon ? '2.75rem' : '1rem',
                        color: error ? '#f87171' : 'rgba(255,255,255,0.4)',
                    }}>
                    {label}
                </label>
                {/* SCRUM-68: Icon ẩn/hiện mật khẩu */}
                {isPwd && (
                    <button type="button" onClick={() => setShowPwd(p => !p)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-300 transition">
                        <i className={`fas ${showPwd ? 'fa-eye-slash' : 'fa-eye'} text-sm`} />
                    </button>
                )}
            </div>
            {/* SCRUM-69: Real-time error feedback */}
            {error && (
                <p className="text-red-400 text-xs mt-1 ml-1 flex items-center gap-1">
                    <i className="fas fa-exclamation-circle text-[10px]" />{error}
                </p>
            )}
        </div>
    );
};

// ========== STRENGTH INDICATOR (SCRUM-69) ==========
const PasswordStrength = ({ password }) => {
    if (!password) return null;
    const checks = [password.length >= 6, /[A-Z]/.test(password), /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password)];
    const score = checks.filter(Boolean).length;
    const colors = ['', '#ef4444', '#f59e0b', '#3b82f6', '#10b981'];
    const labels = ['', 'Yếu', 'Trung bình', 'Khá', 'Mạnh'];
    return (
        <div className="mt-2">
            <div className="flex gap-1 mb-1">
                {[1,2,3,4].map(i => (
                    <div key={i} className="h-1 flex-1 rounded-full transition-all duration-300"
                        style={{ background: i <= score ? colors[score] : 'rgba(255,255,255,0.1)' }} />
                ))}
            </div>
            {score > 0 && <p className="text-xs" style={{ color: colors[score] }}>{labels[score]}</p>}
        </div>
    );
};

// ========== TOAST ==========
function showToast(msg, type = 'info') {
    let t = document.getElementById('app-toast');
    if (!t) {
        t = document.createElement('div');
        t.id = 'app-toast';
        t.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:9999;padding:12px 20px;border-radius:12px;font-size:14px;font-weight:600;color:#fff;transform:translateY(80px);transition:transform .3s ease;box-shadow:0 8px 24px rgba(0,0,0,.15)';
        document.body.appendChild(t);
    }
    const colors = { success: '#10b981', error: '#ef4444', info: '#6366f1' };
    t.style.background = colors[type] || colors.info;
    t.textContent = msg;
    t.style.transform = 'translateY(0)';
    setTimeout(() => { t.style.transform = 'translateY(80px)'; }, 3000);
}

// ========== MAIN COMPONENT ==========
const AuthModal = ({ isOpen, defaultTab = 'login', onClose }) => {
    const { login } = useAuth();
    const [tab, setTab] = useState(defaultTab);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });
    const [googleReady, setGoogleReady] = useState(false);
    const googleBtnRef = useRef(null);
    const overlayRef = useRef(null);

    // SCRUM-69: Validation state
    const [loginForm, setLoginForm] = useState({ username: '', password: '' });
    const [regForm, setRegForm] = useState({ name: '', email: '', password: '', confirm: '' });
    const [errors, setErrors] = useState({});

    // SCRUM-72: Forgot Password states
    const [forgotEmail, setForgotEmail] = useState('');
    const [resetForm, setResetForm] = useState({ otp: '', password: '', confirm: '' });

    useEffect(() => {
        if (isOpen) { setTab(defaultTab); setMessage({ text: '', type: '' }); setErrors({}); }
    }, [isOpen, defaultTab]);

    useEffect(() => {
        const h = (e) => { if (e.key === 'Escape') onClose(); };
        if (isOpen) document.addEventListener('keydown', h);
        return () => document.removeEventListener('keydown', h);
    }, [isOpen, onClose]);

    useEffect(() => {
        if (!isOpen || tab !== 'login') return;
        const t = setTimeout(() => {
            if (window.google?.accounts?.id && googleBtnRef.current) {
                try {
                    window.google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleGoogleCredential, auto_select: false, ux_mode: 'popup' });
                    window.google.accounts.id.renderButton(googleBtnRef.current, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: 300 });
                    setGoogleReady(true);
                } catch {}
            }
        }, 500);
        return () => clearTimeout(t);
    }, [isOpen, tab]);

    if (!isOpen) return null;

    // SCRUM-69: Validators
    const validateField = (field, val) => {
        const e = { ...errors };
        if (field === 'email') {
            e.email = /^[^@]+@[^@]+\.[^@]+$/.test(val) ? '' : 'Email không hợp lệ';
        } else if (field === 'password' || field === 'reset_password') {
            e[field] = val.length >= 6 ? '' : 'Mật khẩu phải có ít nhất 6 ký tự';
        } else if (field === 'confirm') {
            e.confirm = val === regForm.password ? '' : 'Mật khẩu xác nhận không khớp';
        } else if (field === 'reset_confirm') {
            e.reset_confirm = val === resetForm.password ? '' : 'Mật khẩu xác nhận không khớp';
        } else if (field === 'name') {
            e.name = val.trim().length >= 2 ? '' : 'Họ tên phải có ít nhất 2 ký tự';
        }
        setErrors(e);
    };

    const showMsg = (text, type) => setMessage({ text, type });

    const handleGoogleCredential = async (response) => {
        if (!response?.credential) return showMsg('Không nhận được thông tin từ Google!', 'error');
        await finalizeSocialLogin('google', response.credential);
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        if (!loginForm.username || !loginForm.password) return showMsg('Vui lòng nhập đầy đủ!', 'error');
        setLoading(true); setMessage({ text: '', type: '' });
        try {
            const form = new URLSearchParams();
            form.append('username', loginForm.username.trim());
            form.append('password', loginForm.password);
            const res = await fetch(`${API_URL}/login`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'ngrok-skip-browser-warning': 'true' }, body: form });
            const data = await res.json();
            if (data.error) return showMsg(data.error, 'error');
            if (data.success && data.user) {
                const user = { id: data.user.id, username: data.user.username, email: data.user.email, full_name: data.user.full_name || data.user.username, role: data.user.role || 'customer', phone: data.user.phone || '', address: data.user.address || '', avatar: data.user.avatar, token: data.token };
                login(user);
                if (data.token) localStorage.setItem('authToken', data.token);
                showMsg('Đăng nhập thành công!', 'success');
                setTimeout(() => { onClose(); showToast(`Chào ${user.full_name}! 👋`, 'success'); }, 800);
            }
        } catch { showMsg('Không thể kết nối Backend!', 'error'); } finally { setLoading(false); }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        const { name, email, password, confirm } = regForm;
        if (!name || !email || !password || !confirm) return showMsg('Vui lòng nhập đầy đủ!', 'error');
        if (password !== confirm) return showMsg('Mật khẩu xác nhận không khớp!', 'error');
        if (password.length < 6) return showMsg('Mật khẩu phải có ít nhất 6 ký tự!', 'error');
        if (!/^[^@]+@[^@]+\.[^@]+$/.test(email)) return showMsg('Email không hợp lệ!', 'error');
        setLoading(true); setMessage({ text: '', type: '' });
        try {
            const username = name.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '') || `user${Date.now()}`;
            const form = new URLSearchParams();
            form.append('username', username); form.append('password', password);
            form.append('email', email); form.append('full_name', name);
            const res = await fetch(`${API_URL}/register`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'ngrok-skip-browser-warning': 'true' }, body: form });
            const data = await res.json();
            if (data.error) return showMsg(data.error, 'error');
            if (data.success) { showMsg(`🎉 Đăng ký thành công! Username: ${username}`, 'success'); setTimeout(() => { setTab('login'); }, 1800); }
        } catch { showMsg('Lỗi kết nối server!', 'error'); } finally { setLoading(false); }
    };

    const handleGoogleLogin = () => {
        if (!window.google?.accounts?.id) return showMsg('Google SDK chưa sẵn sàng.', 'info');
        try {
            window.google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleGoogleCredential });
            window.google.accounts.id.prompt((n) => {
                if (n.isNotDisplayed() || n.isSkippedMoment()) {
                    window.google.accounts.oauth2.initTokenClient({ client_id: GOOGLE_CLIENT_ID, scope: 'openid email profile', callback: async (r) => { if (r.error) return showMsg('Lỗi Google OAuth', 'error'); await finalizeSocialLoginAccessToken(r.access_token); } }).requestAccessToken();
                }
            });
        } catch (e) { showMsg('Lỗi Google Login: ' + e.message, 'error'); }
    };

    const finalizeSocialLoginAccessToken = async (accessToken) => {
        setLoading(true);
        try {
            const r = await fetch(`${API_URL}/auth/google`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' }, body: JSON.stringify({ token: accessToken }) });
            const data = await r.json();
            if (data.success && data.user) { login({ ...data.user, avatar: data.user.avatar }); onClose(); showToast(`Chào ${data.user.full_name}! 🎉`, 'success'); }
            else showMsg(data.error || 'Lỗi đăng nhập Google!', 'error');
        } catch { showMsg('Lỗi kết nối!', 'error'); } finally { setLoading(false); }
    };

    const finalizeSocialLogin = async (provider, token) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/auth/${provider}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' }, body: JSON.stringify({ token }) });
            const data = await res.json();
            if (data.success && data.user) { login(data.user); onClose(); showToast(`Chào ${data.user.full_name}! 🎉`, 'success'); }
            else showMsg(data.error || 'Lỗi đăng nhập!', 'error');
        } catch { showMsg('Lỗi kết nối!', 'error'); } finally { setLoading(false); }
    };

    // SCRUM-72: Handlers
    const handleForgotPassword = async (e) => {
        e.preventDefault();
        if (!forgotEmail) return showMsg('Vui lòng nhập email!', 'error');
        if (!/^[^@]+@[^@]+\.[^@]+$/.test(forgotEmail)) return showMsg('Email không hợp lệ!', 'error');
        
        setLoading(true); setMessage({ text: '', type: '' });
        try {
            const res = await fetch(`${API_URL}/auth/forgot-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                body: JSON.stringify({ email: forgotEmail })
            });
            const data = await res.json();
            if (data.error) return showMsg(data.error, 'error');
            
            showMsg('Đã gửi mã OTP đến email của bạn!', 'success');
            setTimeout(() => { setTab('reset_password'); setMessage({text:'', type:''}); }, 1500);
        } catch {
            showMsg('Lỗi kết nối server!', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        const { otp, password, confirm } = resetForm;
        if (!otp || !password || !confirm) return showMsg('Vui lòng nhập đầy đủ!', 'error');
        if (password !== confirm) return showMsg('Mật khẩu xác nhận không khớp!', 'error');
        if (password.length < 6) return showMsg('Mật khẩu phải có ít nhất 6 ký tự!', 'error');
        
        setLoading(true); setMessage({ text: '', type: '' });
        try {
            const res = await fetch(`${API_URL}/auth/reset-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                body: JSON.stringify({ email: forgotEmail, otp, new_password: password })
            });
            const data = await res.json();
            if (data.error) return showMsg(data.error, 'error');
            
            showMsg('Đổi mật khẩu thành công! Vui lòng đăng nhập lại.', 'success');
            setTimeout(() => { 
                setTab('login'); 
                setLoginForm({ username: forgotEmail, password: '' });
                setMessage({text:'', type:''}); 
            }, 2000);
        } catch {
            showMsg('Lỗi kết nối server!', 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div ref={overlayRef} className="fixed inset-0 z-[200] flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
            onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}>

            {/* SCRUM-67: Centered card với soft shadow */}
            <div className="w-full max-w-md rounded-[2rem] overflow-hidden shadow-2xl animate-scaleIn"
                style={{ background: 'linear-gradient(145deg,#13131a,#1a1a2e)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 32px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04)' }}>

                {/* Header gradient */}
                <div className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6,#ec4899)', padding: '2rem 1.5rem 1.5rem' }}>
                    <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, white 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
                    <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center transition hover:rotate-90" style={{ background: 'rgba(255,255,255,0.15)' }}>
                        <i className="fas fa-times text-white text-sm" />
                    </button>
                    <div className="relative z-10 text-center">
                        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)' }}>
                            <i className="fas fa-hamburger text-2xl text-white" />
                        </div>
                        <h2 className="text-xl font-extrabold text-white">FastFood Pro</h2>
                        <p className="text-white/60 text-xs mt-1">Đặt món ngon, giao hàng tận nơi</p>
                    </div>
                    {/* Tab switcher */}
                    <div className="relative z-10 flex mt-4 rounded-xl p-1" style={{ background: 'rgba(0,0,0,0.2)' }}>
                        {['login', 'register'].map(t => (
                            <button key={t} onClick={() => { setTab(t); setMessage({ text: '', type: '' }); setErrors({}); }}
                                className="flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-200"
                                style={{ background: tab === t ? 'rgba(255,255,255,0.9)' : 'transparent', color: tab === t ? '#6366f1' : 'rgba(255,255,255,0.6)' }}>
                                {t === 'login' ? 'Đăng nhập' : 'Đăng ký'}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="p-6">
                    {/* Message */}
                    {message.text && (
                        <div className={`flex items-center gap-2 p-3 rounded-xl text-sm mb-4 ${message.type === 'error' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : message.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'}`}>
                            <i className={`fas ${message.type === 'error' ? 'fa-exclamation-circle' : message.type === 'success' ? 'fa-check-circle' : 'fa-info-circle'} text-sm`} />
                            {message.text}
                        </div>
                    )}

                    {/* LOGIN FORM */}
                    {tab === 'login' && (
                        <form onSubmit={handleLogin} className="space-y-4">
                            <FloatingInput name="username" label="Tên đăng nhập / Email" icon="fa-user"
                                value={loginForm.username} onChange={e => setLoginForm(f => ({ ...f, username: e.target.value }))} autoComplete="username" />
                            <FloatingInput name="password" type="password" label="Mật khẩu" icon="fa-lock"
                                value={loginForm.password} onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))} autoComplete="current-password" />

                            <div className="flex justify-end">
                                <button type="button" onClick={() => { setTab('forgot_password'); setMessage({text:'', type:''}); setErrors({}); }}
                                    className="text-xs text-indigo-400 hover:text-indigo-300 transition font-medium">
                                    Quên mật khẩu?
                                </button>
                            </div>

                            <button type="submit" disabled={loading}
                                className="w-full py-3.5 rounded-2xl font-bold text-white text-sm transition-all duration-200 disabled:opacity-60"
                                style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', boxShadow: '0 8px 24px rgba(99,102,241,0.3)' }}>
                                {loading ? <><i className="fas fa-spinner fa-spin mr-2" />Đang đăng nhập...</> : 'Đăng nhập'}
                            </button>

                            <div className="flex items-center gap-3">
                                <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
                                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>hoặc</span>
                                <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
                            </div>

                            <div className="flex flex-col items-center gap-2">
                                <div ref={googleBtnRef} className="w-full flex justify-center min-h-[40px]" />
                                <button type="button" onClick={handleGoogleLogin}
                                    className={`w-full py-3 rounded-xl border border-gray-200 bg-white font-semibold text-gray-600 text-sm hover:bg-gray-50 flex items-center justify-center gap-3 shadow-sm transition-all ${googleReady ? 'hidden' : ''}`}>
                                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                    </svg>
                                    Đăng nhập với Google
                                </button>
                            </div>
                        </form>
                    )}

                    {/* REGISTER FORM */}
                    {tab === 'register' && (
                        <form onSubmit={handleRegister} className="space-y-3">
                            <FloatingInput name="name" label="Họ và tên" icon="fa-user"
                                value={regForm.name} onChange={e => setRegForm(f => ({ ...f, name: e.target.value }))}
                                error={errors.name} onValidate={v => validateField('name', v)} />
                            <FloatingInput name="email" type="email" label="Email" icon="fa-envelope"
                                value={regForm.email} onChange={e => setRegForm(f => ({ ...f, email: e.target.value }))}
                                error={errors.email} onValidate={v => validateField('email', v)} autoComplete="email" />
                            <div>
                                <FloatingInput name="password" type="password" label="Mật khẩu (ít nhất 6 ký tự)" icon="fa-lock"
                                    value={regForm.password} onChange={e => setRegForm(f => ({ ...f, password: e.target.value }))}
                                    error={errors.password} onValidate={v => validateField('password', v)} autoComplete="new-password" />
                                {/* SCRUM-69: Password strength */}
                                <PasswordStrength password={regForm.password} />
                            </div>
                            <FloatingInput name="confirm" type="password" label="Xác nhận mật khẩu" icon="fa-shield-alt"
                                value={regForm.confirm} onChange={e => setRegForm(f => ({ ...f, confirm: e.target.value }))}
                                error={errors.confirm} onValidate={v => validateField('confirm', v)} autoComplete="new-password" />

                            <button type="submit" disabled={loading}
                                className="w-full py-3.5 rounded-2xl font-bold text-white text-sm transition-all duration-200 disabled:opacity-60 mt-2"
                                style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', boxShadow: '0 8px 24px rgba(99,102,241,0.3)' }}>
                                {loading ? <><i className="fas fa-spinner fa-spin mr-2" />Đang đăng ký...</> : 'Tạo tài khoản'}
                            </button>
                        </form>
                    )}

                    {/* FORGOT PASSWORD FORM */}
                    {tab === 'forgot_password' && (
                        <form onSubmit={handleForgotPassword} className="space-y-4">
                            <div className="text-center mb-4">
                                <h3 className="text-lg font-bold text-white">Quên Mật Khẩu</h3>
                                <p className="text-xs text-gray-400 mt-1">Nhập email của bạn để nhận mã xác thực (OTP)</p>
                            </div>
                            
                            <FloatingInput name="forgot_email" type="email" label="Email của bạn" icon="fa-envelope"
                                value={forgotEmail} onChange={e => setForgotEmail(e.target.value)}
                                error={errors.email} onValidate={v => validateField('email', v)} autoComplete="email" />

                            <button type="submit" disabled={loading}
                                className="w-full py-3.5 rounded-2xl font-bold text-white text-sm transition-all duration-200 disabled:opacity-60"
                                style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', boxShadow: '0 8px 24px rgba(99,102,241,0.3)' }}>
                                {loading ? <><i className="fas fa-spinner fa-spin mr-2" />Đang gửi...</> : 'Gửi mã OTP'}
                            </button>
                            
                            <div className="text-center mt-3">
                                <button type="button" onClick={() => { setTab('login'); setMessage({text:'', type:''}); }}
                                    className="text-xs text-gray-400 hover:text-indigo-400 transition font-medium">
                                    <i className="fas fa-arrow-left mr-1"></i> Quay lại đăng nhập
                                </button>
                            </div>
                        </form>
                    )}

                    {/* RESET PASSWORD FORM */}
                    {tab === 'reset_password' && (
                        <form onSubmit={handleResetPassword} className="space-y-3">
                            <div className="text-center mb-4">
                                <h3 className="text-lg font-bold text-white">Đặt Lại Mật Khẩu</h3>
                                <p className="text-xs text-gray-400 mt-1">Mã OTP đã được gửi đến: <strong className="text-indigo-400">{forgotEmail}</strong></p>
                            </div>

                            <FloatingInput name="otp" type="text" label="Mã OTP (6 chữ số)" icon="fa-key"
                                value={resetForm.otp} onChange={e => setResetForm(f => ({ ...f, otp: e.target.value }))} />
                                
                            <div>
                                <FloatingInput name="reset_password" type="password" label="Mật khẩu mới" icon="fa-lock"
                                    value={resetForm.password} onChange={e => setResetForm(f => ({ ...f, password: e.target.value }))}
                                    error={errors.reset_password} onValidate={v => validateField('reset_password', v)} autoComplete="new-password" />
                                <PasswordStrength password={resetForm.password} />
                            </div>
                            
                            <FloatingInput name="reset_confirm" type="password" label="Xác nhận mật khẩu mới" icon="fa-shield-alt"
                                value={resetForm.confirm} onChange={e => setResetForm(f => ({ ...f, confirm: e.target.value }))}
                                error={errors.reset_confirm} onValidate={v => validateField('reset_confirm', v)} autoComplete="new-password" />

                            <button type="submit" disabled={loading}
                                className="w-full py-3.5 rounded-2xl font-bold text-white text-sm transition-all duration-200 disabled:opacity-60 mt-2"
                                style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', boxShadow: '0 8px 24px rgba(99,102,241,0.3)' }}>
                                {loading ? <><i className="fas fa-spinner fa-spin mr-2" />Đang xử lý...</> : 'Đặt lại mật khẩu'}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AuthModal;
