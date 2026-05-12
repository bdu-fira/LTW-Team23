import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';

const Navbar = ({ currentUser, onOpenAuth, onToggleCart, cartCount, onLogout, cartBounce, cartIconRef }) => {
    const [userDropdown, setUserDropdown] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const location = useLocation();
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setUserDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        setUserDropdown(false);
        setMobileOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const navLinks = [
        { to: '/', label: 'Trang Chủ', icon: 'fa-house' },
        { to: '/menu', label: 'Thực Đơn', icon: 'fa-utensils' },
        { to: '/khuyenmai', label: 'Khuyến Mãi', icon: 'fa-tag' },
    ];

    const isActive = (path) => location.pathname === path;

    return (
        <>
            <header
                className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
                    scrolled ? 'py-2' : 'py-3'
                }`}
            >
                <div className="container mx-auto px-4">
                    <div className={`glass-white rounded-2xl px-5 py-3 flex items-center justify-between gap-4 transition-all duration-500 ${
                        scrolled ? 'shadow-lg' : 'shadow-md'
                    }`}>

                        {/* ── Logo ── */}
                        <Link to="/" className="flex items-center gap-2.5 flex-shrink-0 group">
                            <div className="w-9 h-9 rounded-xl brand-gradient flex items-center justify-center shadow-md group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                                <i className="fas fa-burger text-white text-sm"></i>
                            </div>
                            <div className="flex flex-col leading-none">
                                <span className="font-['Lexend'] font-black text-[17px] tracking-tight text-[#1a1a1a]">
                                    FastFood<span className="text-brand-500">Pro</span>
                                </span>
                                <span className="text-[9px] font-medium text-gray-400 tracking-widest uppercase">Premium Dining</span>
                            </div>
                        </Link>

                        {/* ── Desktop Nav ── */}
                        <nav className="hidden lg:flex items-center gap-1">
                            {navLinks.map(link => (
                                <Link
                                    key={link.to}
                                    to={link.to}
                                    className={`relative px-4 py-2 rounded-xl text-[13px] font-['Lexend'] font-600 tracking-wide transition-all duration-200 flex items-center gap-2 ${
                                        isActive(link.to)
                                            ? 'text-[#FF5733] bg-orange-50'
                                            : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
                                    }`}
                                >
                                    <i className={`fas ${link.icon} text-[11px] ${isActive(link.to) ? 'opacity-100' : 'opacity-40'}`}></i>
                                    {link.label}
                                    {isActive(link.to) && (
                                        <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-[#FF5733]"></span>
                                    )}
                                </Link>
                            ))}
                        </nav>

                        {/* ── Actions ── */}
                        <div className="flex items-center gap-2" ref={dropdownRef}>
                            {/* Cart */}
                            <button
                                id="cart-icon-btn"
                                ref={cartIconRef}
                                onClick={onToggleCart}
                                className={`relative p-2.5 rounded-xl bg-orange-50 border border-orange-100 hover:bg-orange-100 transition-all duration-200 group ${cartBounce ? 'cart-bounce' : ''}`}
                            >
                                <i className="fas fa-shopping-bag text-[#FF5733] text-base group-hover:scale-110 transition-transform"></i>
                                {cartCount > 0 && (
                                    <span className="absolute -top-1 -right-1 w-5 h-5 brand-gradient text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white shadow-md">
                                        {cartCount > 9 ? '9+' : cartCount}
                                    </span>
                                )}
                            </button>

                            <div className="hidden sm:block w-px h-7 bg-gray-100"></div>

                            {/* User */}
                            {currentUser ? (
                                <div className="relative">
                                    <button
                                        onClick={() => setUserDropdown(prev => !prev)}
                                        className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-all group"
                                    >
                                        <img
                                            src={currentUser.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.full_name)}&background=FF5733&color=fff&bold=true&font-size=0.4`}
                                            alt="avatar"
                                            className="w-8 h-8 rounded-lg object-cover border-2 border-orange-100 group-hover:border-orange-200 transition-all"
                                        />
                                        <div className="hidden sm:flex flex-col items-start">
                                            <span className="text-[12px] font-['Lexend'] font-700 text-gray-800 max-w-[90px] truncate leading-tight">
                                                {currentUser.full_name}
                                            </span>
                                            <span className="text-[10px] text-[#FF5733] font-medium">{currentUser.role}</span>
                                        </div>
                                        <i className={`fas fa-chevron-down text-[9px] text-gray-300 transition-transform duration-300 ${userDropdown ? 'rotate-180' : ''}`}></i>
                                    </button>

                                    {/* Dropdown */}
                                    {userDropdown && (
                                        <div className="absolute top-full right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 animate-scaleIn overflow-hidden">
                                            <div className="px-4 py-3 border-b border-gray-50">
                                                <p className="text-[11px] text-gray-400 font-medium mb-0.5">Đăng nhập với</p>
                                                <p className="text-[13px] font-['Lexend'] font-600 text-gray-800 truncate">{currentUser.email}</p>
                                            </div>

                                            {currentUser.role === 'admin' && (
                                                <Link to="/admin" onClick={() => setUserDropdown(false)}
                                                    className="flex items-center gap-3 px-4 py-2.5 text-[13px] text-gray-600 hover:text-[#FF5733] hover:bg-orange-50 transition-colors">
                                                    <i className="fas fa-gauge-high w-4 text-center opacity-50"></i>
                                                    Quản trị viên
                                                </Link>
                                            )}

                                            <Link to="/profile" onClick={() => setUserDropdown(false)}
                                                className="flex items-center gap-3 px-4 py-2.5 text-[13px] text-gray-600 hover:text-[#FF5733] hover:bg-orange-50 transition-colors">
                                                <i className="fas fa-user w-4 text-center opacity-50"></i>
                                                Hồ sơ của tôi
                                            </Link>

                                            <div className="h-px bg-gray-50 my-1 mx-3"></div>

                                            <button onClick={() => { onLogout(); setUserDropdown(false); }}
                                                className="w-full flex items-center gap-3 px-4 py-2.5 text-[13px] text-red-500 hover:bg-red-50 transition-colors">
                                                <i className="fas fa-right-from-bracket w-4 text-center opacity-60"></i>
                                                Đăng xuất
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <button
                                    onClick={() => onOpenAuth('login')}
                                    className="btn btn-primary btn-sm hidden sm:flex"
                                >
                                    <i className="fas fa-right-to-bracket text-[11px]"></i>
                                    Đăng nhập
                                </button>
                            )}

                            {/* Hamburger */}
                            <button
                                onClick={() => setMobileOpen(prev => !prev)}
                                className="lg:hidden p-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors"
                            >
                                <i className={`fas ${mobileOpen ? 'fa-xmark' : 'fa-bars'} text-gray-600 text-base`}></i>
                            </button>
                        </div>
                    </div>
                </div>

                {/* ── Mobile Menu ── */}
                <div className={`lg:hidden container mx-auto px-4 transition-all duration-300 overflow-hidden ${
                    mobileOpen ? 'max-h-[500px] opacity-100 mt-2' : 'max-h-0 opacity-0'
                }`}>
                    <div className="glass-white rounded-2xl px-4 py-4 shadow-lg flex flex-col gap-1">
                        {navLinks.map(link => (
                            <Link
                                key={link.to}
                                to={link.to}
                                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-['Lexend'] font-600 transition-all ${
                                    isActive(link.to)
                                        ? 'text-[#FF5733] bg-orange-50'
                                        : 'text-gray-600 hover:bg-gray-50'
                                }`}
                            >
                                <i className={`fas ${link.icon} w-5 text-center ${isActive(link.to) ? 'text-[#FF5733]' : 'text-gray-400'}`}></i>
                                {link.label}
                            </Link>
                        ))}

                        <div className="h-px bg-gray-100 my-2"></div>

                        {!currentUser && (
                            <button
                                onClick={() => { onOpenAuth('login'); setMobileOpen(false); }}
                                className="btn btn-primary w-full"
                            >
                                <i className="fas fa-right-to-bracket"></i>
                                Đăng nhập
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {/* Spacer for fixed header */}
            <div className="h-20"></div>
        </>
    );
};

export default Navbar;
