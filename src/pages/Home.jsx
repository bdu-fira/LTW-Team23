import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import BannerSlider from '../components/BannerSlider';
import ProductCard, { SkeletonCard } from '../components/ProductCard';
import api from '../api/api';

// Intersection observer hook for fade-in
const useInView = (threshold = 0.1) => {
    const ref = useRef(null);
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const obs = new IntersectionObserver(
            ([entry]) => { if (entry.isIntersecting) { setInView(true); obs.disconnect(); } },
            { threshold }
        );
        if (ref.current) obs.observe(ref.current);
        return () => obs.disconnect();
    }, [threshold]);
    return [ref, inView];
};

// Section wrapper with fade-up animation
const FadeSection = ({ children, delay = 0, className = '' }) => {
    const [ref, inView] = useInView(0.08);
    return (
        <div
            ref={ref}
            className={`transition-all duration-700 ${className}`}
            style={{
                opacity: inView ? 1 : 0,
                transform: inView ? 'translateY(0)' : 'translateY(32px)',
                transitionDelay: `${delay}ms`,
            }}
        >
            {children}
        </div>
    );
};

const PROMO_CARDS = [
    {
        icon: 'fa-percent',
        emoji: '🔥',
        label: 'GIẢM 20%',
        sub: 'Đơn từ 200.000đ',
        code: 'PRO20',
        gradient: 'linear-gradient(135deg, #FF5733, #C70039)',
        shadow: 'rgba(255,87,51,0.3)',
    },
    {
        icon: 'fa-truck-fast',
        emoji: '🚀',
        label: 'FREE SHIP',
        sub: 'Đơn hàng đầu tiên',
        code: 'WELCOME',
        gradient: 'linear-gradient(135deg, #1a1a2e, #16213e)',
        shadow: 'rgba(26,26,46,0.25)',
    },
    {
        icon: 'fa-box-open',
        emoji: '🎁',
        label: 'COMBO 10%',
        sub: 'Khi mua từ 2 món',
        code: 'COMBO10',
        gradient: 'linear-gradient(135deg, #10b981, #059669)',
        shadow: 'rgba(16,185,129,0.25)',
    },
];

const Home = ({ onAddToCart, onOpenDetail, cartIconRef }) => {
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetch = async () => {
            setIsLoading(true);
            const data = await api.getProducts();
            if (!data.error) setProducts(data.slice(0, 8));
            setIsLoading(false);
        };
        fetch();
    }, []);

    return (
        <div className="bg-[#fafafa]">
            <BannerSlider />

            <main className="container mx-auto px-6 py-20 space-y-24">

                {/* ── Special Offers ── */}
                <FadeSection>
                    <div className="flex items-end justify-between mb-8">
                        <div>
                            <p className="text-[11px] font-['Lexend'] font-600 text-[#FF5733] uppercase tracking-[0.25em] mb-2">Special Offers</p>
                            <h2 className="text-3xl md:text-4xl font-['Lexend'] font-black text-gray-900 tracking-tight">
                                Ưu Đãi <span className="brand-gradient-text">Hôm Nay</span>
                            </h2>
                        </div>
                        <Link
                            to="/khuyenmai"
                            className="hidden md:flex items-center gap-2 text-[13px] font-['Lexend'] font-600 text-gray-400 hover:text-[#FF5733] transition-colors"
                        >
                            Xem tất cả <i className="fas fa-arrow-right text-[10px]"></i>
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {PROMO_CARDS.map((promo, i) => (
                            <div
                                key={promo.code}
                                className="relative overflow-hidden rounded-[28px] p-7 cursor-pointer group transition-all duration-400 hover:-translate-y-2"
                                style={{
                                    background: promo.gradient,
                                    boxShadow: `0 16px 40px ${promo.shadow}`,
                                }}
                            >
                                <div className="absolute -right-6 -top-6 text-[7rem] opacity-10 group-hover:opacity-15 group-hover:rotate-12 transition-all duration-500">
                                    {promo.emoji}
                                </div>
                                <div className="relative z-10">
                                    <p className="text-[10px] font-['Lexend'] font-600 text-white/60 uppercase tracking-widest mb-2">{promo.sub}</p>
                                    <h3 className="text-3xl font-['Lexend'] font-black text-white mb-5 leading-none">{promo.label}</h3>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-['Lexend'] font-600 px-3 py-1.5 rounded-full bg-white/15 text-white tracking-widest border border-white/20">
                                            CODE: {promo.code}
                                        </span>
                                        <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-1 transition-transform">
                                            <i className="fas fa-copy text-white text-[11px]"></i>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </FadeSection>

                {/* ── Featured Menu ── */}
                <FadeSection delay={100}>
                    <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 mb-10">
                        <div>
                            <p className="text-[11px] font-['Lexend'] font-600 text-[#FF5733] uppercase tracking-[0.25em] mb-2">Our Menu</p>
                            <h2 className="text-3xl md:text-4xl font-['Lexend'] font-black text-gray-900 tracking-tight">
                                Thực Đơn <span className="brand-gradient-text">Đặc Sắc</span>
                            </h2>
                            <p className="text-[14px] text-gray-400 font-['Roboto'] mt-2">Những món ăn được tinh tuyển bởi đầu bếp hàng đầu</p>
                        </div>
                        <Link
                            to="/menu"
                            className="btn btn-outline flex-shrink-0"
                        >
                            Xem toàn bộ menu <i className="fas fa-arrow-right text-[11px]"></i>
                        </Link>
                    </div>

                    {isLoading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {Array(8).fill(0).map((_, i) => <SkeletonCard key={i} />)}
                        </div>
                    ) : products.length === 0 ? (
                        <div className="text-center py-24 bg-white rounded-[28px] border border-gray-100">
                            <div className="text-5xl mb-4">🍽️</div>
                            <h3 className="font-['Lexend'] font-700 text-gray-500 text-lg">Chưa có món ăn nào</h3>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {products.map((product, i) => (
                                <FadeSection key={product.product_id} delay={i * 60}>
                                    <ProductCard
                                        product={product}
                                        onAddToCart={onAddToCart}
                                        onOpenDetail={onOpenDetail}
                                        cartIconRef={cartIconRef}
                                    />
                                </FadeSection>
                            ))}
                        </div>
                    )}
                </FadeSection>

                {/* ── Why Choose Us ── */}
                <FadeSection delay={200}>
                    <div className="bg-white rounded-[32px] p-10 md:p-14 border border-gray-100"
                        style={{ boxShadow: '0 8px 40px rgba(0,0,0,0.05)' }}>
                        <div className="text-center mb-12">
                            <p className="text-[11px] font-['Lexend'] font-600 text-[#FF5733] uppercase tracking-[0.25em] mb-3">Tại Sao Chọn Chúng Tôi</p>
                            <h2 className="text-3xl md:text-4xl font-['Lexend'] font-black text-gray-900 tracking-tight">
                                Trải Nghiệm <span className="brand-gradient-text">5 Sao</span>
                            </h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                            {[
                                { icon: 'fa-truck-fast', emoji: '⚡', title: 'Giao Hàng Nhanh', desc: 'Giao hàng trong 30 phút tại khu vực nội thành' },
                                { icon: 'fa-leaf', emoji: '🌿', title: 'Nguyên Liệu Tươi', desc: 'Nguyên liệu tươi sạch mỗi ngày từ trang trại' },
                                { icon: 'fa-award', emoji: '🏆', title: 'Chất Lượng Cao', desc: 'Tiêu chuẩn nhà hàng 5 sao trong từng món' },
                                { icon: 'fa-headset', emoji: '💬', title: 'Hỗ Trợ 24/7', desc: 'Đội ngũ chăm sóc khách hàng luôn sẵn sàng' },
                            ].map((item, i) => (
                                <div key={i} className="text-center group">
                                    <div className="w-16 h-16 rounded-2xl bg-orange-50 flex items-center justify-center mx-auto mb-4 text-2xl group-hover:scale-110 group-hover:bg-orange-100 transition-all duration-300">
                                        {item.emoji}
                                    </div>
                                    <h4 className="font-['Lexend'] font-700 text-gray-900 text-[15px] mb-2">{item.title}</h4>
                                    <p className="text-[13px] text-gray-400 font-['Roboto'] leading-relaxed">{item.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </FadeSection>
            </main>
        </div>
    );
};

export default Home;
