import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
    const currentYear = new Date().getFullYear();

    const links = {
        explore: [
            { label: 'Trang Chủ', to: '/' },
            { label: 'Thực Đơn', to: '/menu' },
            { label: 'Khuyến Mãi', to: '/khuyenmai' },
            { label: 'Về Chúng Tôi', to: '#' },
        ],
        support: [
            { label: 'Câu hỏi thường gặp', to: '#' },
            { label: 'Chính sách đổi trả', to: '#' },
            { label: 'Điều khoản sử dụng', to: '#' },
            { label: 'Bảo mật thông tin', to: '#' },
        ],
    };

    const socials = [
        { icon: 'fa-facebook-f', href: '#', color: '#1877F2', label: 'Facebook' },
        { icon: 'fa-instagram', href: '#', color: '#E1306C', label: 'Instagram' },
        { icon: 'fa-tiktok', href: '#', color: '#000000', label: 'TikTok' },
        { icon: 'fa-youtube', href: '#', color: '#FF0000', label: 'YouTube' },
    ];

    const contacts = [
        { icon: 'fa-location-dot', text: '123 Đường Hải Âu, Đà Nẵng' },
        { icon: 'fa-phone', text: '1900 6789' },
        { icon: 'fa-envelope', text: 'hello@fastfoodpro.vn' },
        { icon: 'fa-clock', text: 'Mở cửa: 08:00 – 23:00' },
    ];

    return (
        <footer className="bg-[#1a1a1a] text-white pt-16 pb-8 relative overflow-hidden">
            {/* Decorative top glow */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#FF5733]/50 to-transparent"></div>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-24 bg-[#FF5733]/8 blur-[60px] rounded-full"></div>

            <div className="container mx-auto px-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-14">
                    {/* Brand */}
                    <div className="space-y-6">
                        <Link to="/" className="flex items-center gap-3 group">
                            <div className="w-11 h-11 rounded-2xl brand-gradient flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                <i className="fas fa-burger text-white text-lg"></i>
                            </div>
                            <div>
                                <div className="font-['Lexend'] font-black text-xl tracking-tight">
                                    FastFood<span className="text-[#FF5733]">Pro</span>
                                </div>
                                <div className="text-[10px] text-white/30 tracking-widest uppercase">Premium Dining</div>
                            </div>
                        </Link>

                        <p className="text-sm text-white/50 leading-relaxed max-w-[220px] font-['Roboto']">
                            Tinh hoa ẩm thực nhanh với tiêu chuẩn nhà hàng. Tận tâm phục vụ, trọn vẹn hương vị.
                        </p>

                        {/* Social Links */}
                        <div className="flex gap-3">
                            {socials.map(s => (
                                <a
                                    key={s.label}
                                    href={s.href}
                                    aria-label={s.label}
                                    className="w-9 h-9 rounded-xl bg-white/5 border border-white/8 flex items-center justify-center text-white/40 hover:text-white hover:border-white/20 hover:-translate-y-1 transition-all duration-200 text-[13px]"
                                    style={{ '--hover-color': s.color }}
                                    onMouseEnter={e => e.currentTarget.style.background = s.color + '22'}
                                    onMouseLeave={e => e.currentTarget.style.background = ''}
                                >
                                    <i className={`fab ${s.icon}`}></i>
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Explore */}
                    <div>
                        <h4 className="font-['Lexend'] font-700 text-[13px] uppercase tracking-[0.12em] text-white/40 mb-6">Khám Phá</h4>
                        <ul className="space-y-3">
                            {links.explore.map(link => (
                                <li key={link.label}>
                                    <Link
                                        to={link.to}
                                        className="group flex items-center gap-2 text-[14px] text-white/55 hover:text-white font-['Roboto'] transition-colors duration-200"
                                    >
                                        <span className="w-0 h-px bg-[#FF5733] group-hover:w-5 transition-all duration-300"></span>
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Support */}
                    <div>
                        <h4 className="font-['Lexend'] font-700 text-[13px] uppercase tracking-[0.12em] text-white/40 mb-6">Hỗ Trợ</h4>
                        <ul className="space-y-3">
                            {links.support.map(link => (
                                <li key={link.label}>
                                    <a
                                        href={link.to}
                                        className="group flex items-center gap-2 text-[14px] text-white/55 hover:text-white font-['Roboto'] transition-colors duration-200"
                                    >
                                        <span className="w-0 h-px bg-[#FF5733] group-hover:w-5 transition-all duration-300"></span>
                                        {link.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact & Newsletter */}
                    <div>
                        <h4 className="font-['Lexend'] font-700 text-[13px] uppercase tracking-[0.12em] text-white/40 mb-6">Liên Hệ</h4>
                        <ul className="space-y-4 mb-8">
                            {contacts.map((c, i) => (
                                <li key={i} className="flex items-start gap-3">
                                    <div className="w-7 h-7 rounded-lg bg-[#FF5733]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                                        <i className={`fas ${c.icon} text-[11px] text-[#FF5733]`}></i>
                                    </div>
                                    <span className="text-[13px] text-white/55 font-['Roboto'] leading-snug">{c.text}</span>
                                </li>
                            ))}
                        </ul>

                        {/* Newsletter */}
                        <div>
                            <p className="text-[12px] text-white/35 mb-3 font-['Roboto']">Nhận ưu đãi độc quyền:</p>
                            <div className="flex gap-2">
                                <input
                                    type="email"
                                    placeholder="Email của bạn..."
                                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-[13px] text-white placeholder:text-white/25 focus:outline-none focus:border-[#FF5733]/50 transition-colors"
                                />
                                <button className="px-4 py-2.5 brand-gradient rounded-xl text-white text-[12px] font-['Lexend'] font-600 hover:opacity-90 hover:scale-105 transition-all flex-shrink-0">
                                    <i className="fas fa-paper-plane"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom bar */}
                <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
                    <p className="text-[12px] text-white/25 font-['Roboto']">
                        © {currentYear} FastFood Pro. Bảo lưu mọi quyền.
                    </p>
                    <div className="flex items-center gap-2">
                        <span className="text-[11px] text-white/20 font-['Roboto']">Made with</span>
                        <i className="fas fa-heart text-[#FF5733] text-[11px]"></i>
                        <span className="text-[11px] text-white/20 font-['Roboto']">in Việt Nam</span>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
