import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const MobileBottomNav = ({ onOpenAuth, cartCount, onToggleCart, currentUser }) => {
    const location = useLocation();
    const isActive = (path) => location.pathname === path;

    const tabs = [
        { path: '/', icon: 'fa-home', label: 'Trang chủ' },
        { path: '/menu', icon: 'fa-utensils', label: 'Thực đơn' },
        { path: null, icon: 'fa-shopping-cart', label: 'Giỏ hàng', action: onToggleCart, badge: cartCount },
        { path: '/khuyenmai', icon: 'fa-ticket-alt', label: 'Khuyến mãi' },
        ...(currentUser
            ? [{ path: '/profile', icon: 'fa-user-circle', label: 'Cá nhân' }]
            : [{ path: null, action: () => onOpenAuth('login'), icon: 'fa-sign-in-alt', label: 'Đăng nhập' }]),
    ];

    return (
        <div
            className="md:hidden fixed bottom-0 left-0 right-0 flex justify-around items-center px-2 py-2 z-40"
            style={{
                background: 'rgba(15,15,15,0.97)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderTop: '1px solid rgba(255,255,255,0.07)',
                boxShadow: '0 -8px 32px rgba(0,0,0,0.5)',
            }}
        >
            {tabs.map((tab) => {
                const active = tab.path && isActive(tab.path);
                const content = (
                    <div
                        className="flex flex-col items-center gap-0.5 relative px-2 py-1 rounded-xl transition-all duration-200"
                        style={{ color: active ? '#ef4444' : 'rgba(255,255,255,0.4)' }}
                    >
                        <div className="relative">
                            <i
                                className={`fas ${tab.icon} text-xl transition-all duration-200`}
                                style={{
                                    filter: active ? 'drop-shadow(0 0 6px rgba(239,68,68,0.6))' : 'none',
                                }}
                            ></i>
                            {tab.badge > 0 && (
                                <span className="absolute -top-1.5 -right-2 fast-food-gradient text-white text-[9px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
                                    {tab.badge > 9 ? '9+' : tab.badge}
                                </span>
                            )}
                        </div>
                        <span
                            className="text-[9px] font-bold tracking-wide"
                            style={{ color: active ? '#ef4444' : 'rgba(255,255,255,0.35)' }}
                        >
                            {tab.label}
                        </span>
                        {active && (
                            <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full"
                                style={{ background: '#ef4444', boxShadow: '0 0 6px rgba(239,68,68,0.8)' }}>
                            </span>
                        )}
                    </div>
                );

                if (tab.action) {
                    return (
                        <button key={tab.label} onClick={tab.action} className="flex-1 flex justify-center">
                            {content}
                        </button>
                    );
                }
                return (
                    <Link key={tab.path} to={tab.path} className="flex-1 flex justify-center">
                        {content}
                    </Link>
                );
            })}
        </div>
    );
};

export default MobileBottomNav;
