import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';

const SLIDES = [
    {
        id: 1,
        badge: 'Best Seller',
        title: 'Combo Pizza\nÝ Đỉnh Cao',
        highlight: 'Chỉ từ 129K',
        desc: 'Thưởng thức hương vị Ý chuẩn vị với nguyên liệu nhập khẩu tươi ngon mỗi ngày.',
        image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=900&auto=format&fit=crop',
        cta: 'Đặt ngay',
        ctaLink: '/menu',
        tag: '🍕 Pizza',
        bg: 'linear-gradient(135deg, #fff7f5 0%, #ffeee9 100%)',
    },
    {
        id: 2,
        badge: 'Hot Deal',
        title: 'Burger Bò\nWagyu Mỹ',
        highlight: 'Giảm 30%',
        desc: 'Thịt bò Wagyu A5 tan chảy trong miệng cùng sốt đặc biệt bí truyền.',
        image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&auto=format&fit=crop',
        cta: 'Xem thực đơn',
        ctaLink: '/menu',
        tag: '🍔 Burger',
        bg: 'linear-gradient(135deg, #fff9f5 0%, #fff2e8 100%)',
    },
    {
        id: 3,
        badge: 'New',
        title: 'Gà Rán\nGiòn Tan',
        highlight: 'Từ 79K',
        desc: 'Công thức ướp đặc biệt 12 loại gia vị, chiên giòn vàng ươm hấp dẫn.',
        image: 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=900&auto=format&fit=crop',
        cta: 'Thử ngay',
        ctaLink: '/menu',
        tag: '🍗 Gà Rán',
        bg: 'linear-gradient(135deg, #fffff5 0%, #fffde8 100%)',
    },
];

const CATEGORIES = [
    { icon: '🍔', label: 'Burger', id: null },
    { icon: '🍕', label: 'Pizza', id: null },
    { icon: '🍗', label: 'Gà Rán', id: null },
    { icon: '🌮', label: 'Fastfood', id: null },
    { icon: '🥤', label: 'Đồ Uống', id: null },
    { icon: '🍰', label: 'Tráng Miệng', id: null },
];

const BannerSlider = () => {
    const [current, setCurrent] = useState(0);
    const [animating, setAnimating] = useState(false);
    const [direction, setDirection] = useState('next');

    const goTo = useCallback((idx) => {
        if (animating || idx === current) return;
        setDirection(idx > current ? 'next' : 'prev');
        setAnimating(true);
        setTimeout(() => {
            setCurrent(idx);
            setAnimating(false);
        }, 400);
    }, [animating, current]);

    const next = useCallback(() => goTo((current + 1) % SLIDES.length), [current, goTo]);
    const prev = useCallback(() => goTo((current - 1 + SLIDES.length) % SLIDES.length), [current, goTo]);

    // Auto-play
    useEffect(() => {
        const timer = setInterval(next, 6000);
        return () => clearInterval(timer);
    }, [next]);

    const slide = SLIDES[current];

    return (
        <section className="relative overflow-hidden">
            {/* Main Slide */}
            <div
                className="relative min-h-[85vh] md:min-h-[90vh] flex items-center transition-all duration-700"
                style={{ background: slide.bg }}
            >
                {/* Decorative circles */}
                <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full"
                    style={{ background: 'radial-gradient(circle, rgba(255,87,51,0.06) 0%, transparent 70%)' }}>
                </div>
                <div className="absolute bottom-[-5%] left-[-5%] w-[400px] h-[400px] rounded-full"
                    style={{ background: 'radial-gradient(circle, rgba(199,0,57,0.04) 0%, transparent 70%)' }}>
                </div>

                <div className="container mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center py-16">
                    {/* Text Content */}
                    <div
                        className={`space-y-7 transition-all duration-500 ${
                            animating ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'
                        }`}
                    >
                        {/* Badge */}
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-orange-100 shadow-sm">
                            <span className="w-2 h-2 rounded-full bg-[#FF5733] animate-pulse"></span>
                            <span className="text-[12px] font-['Lexend'] font-600 text-[#FF5733] tracking-wide uppercase">{slide.badge}</span>
                        </div>

                        {/* Title */}
                        <h1 className="text-5xl md:text-6xl lg:text-7xl font-['Lexend'] font-black text-gray-900 leading-[1.05] tracking-tight">
                            {slide.title.split('\n').map((line, i) => (
                                <React.Fragment key={i}>
                                    {line}
                                    {i < slide.title.split('\n').length - 1 && <br />}
                                </React.Fragment>
                            ))}
                        </h1>

                        {/* Highlight price */}
                        <div className="inline-block">
                            <span className="text-4xl md:text-5xl font-['Lexend'] font-black brand-gradient-text">
                                {slide.highlight}
                            </span>
                        </div>

                        {/* Description */}
                        <p className="text-base md:text-lg text-gray-500 font-['Roboto'] max-w-md leading-relaxed">
                            {slide.desc}
                        </p>

                        {/* CTAs */}
                        <div className="flex flex-wrap items-center gap-4 pt-2">
                            <Link to={slide.ctaLink} className="btn btn-primary btn-lg group">
                                {slide.cta}
                                <i className="fas fa-arrow-right text-[12px] group-hover:translate-x-1 transition-transform"></i>
                            </Link>
                            <Link to="/menu" className="btn btn-ghost btn-lg">
                                Xem thực đơn
                            </Link>
                        </div>

                        {/* Stats */}
                        <div className="flex items-center gap-6 pt-2">
                            {[
                                { num: '500+', label: 'Món ngon' },
                                { num: '4.9★', label: 'Đánh giá' },
                                { num: '30min', label: 'Giao hàng' },
                            ].map(stat => (
                                <div key={stat.label} className="text-center">
                                    <div className="font-['Lexend'] font-black text-xl text-gray-900">{stat.num}</div>
                                    <div className="text-[11px] text-gray-400 font-['Roboto']">{stat.label}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Image */}
                    <div className={`relative hidden lg:flex items-center justify-center transition-all duration-500 ${
                        animating ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
                    }`}>
                        {/* Tag */}
                        <div className="absolute top-4 left-4 z-10 px-3 py-1.5 bg-white rounded-full shadow-md text-[13px] font-['Lexend'] font-600 text-gray-700">
                            {slide.tag}
                        </div>

                        {/* Main image */}
                        <div className="relative w-full max-w-[460px] aspect-square">
                            <div className="absolute inset-0 brand-gradient rounded-[3.5rem] opacity-10 blur-[40px] scale-90"></div>
                            <img
                                src={slide.image}
                                alt={slide.title}
                                className="relative z-10 w-full h-full object-cover rounded-[3.5rem] shadow-2xl border-[8px] border-white"
                            />

                            {/* Floating price badge */}
                            <div className="absolute -bottom-4 -left-4 z-20 bg-white rounded-2xl px-5 py-3 shadow-xl border border-orange-100">
                                <div className="text-[11px] text-gray-400 font-['Roboto']">Giá chỉ từ</div>
                                <div className="text-xl font-['Lexend'] font-black text-[#FF5733]">{slide.highlight}</div>
                            </div>

                            {/* Floating rating */}
                            <div className="absolute -top-3 -right-3 z-20 bg-white rounded-2xl px-4 py-2.5 shadow-xl border border-orange-100 flex items-center gap-2">
                                <i className="fas fa-star text-amber-400 text-sm"></i>
                                <span className="font-['Lexend'] font-black text-gray-800">4.9</span>
                                <span className="text-[11px] text-gray-400">(2.4k)</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Arrow Controls */}
                <button
                    onClick={prev}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 bg-white rounded-xl shadow-md border border-gray-100 flex items-center justify-center text-gray-500 hover:text-[#FF5733] hover:border-orange-200 hover:scale-105 transition-all z-10"
                >
                    <i className="fas fa-chevron-left text-sm"></i>
                </button>
                <button
                    onClick={next}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 bg-white rounded-xl shadow-md border border-gray-100 flex items-center justify-center text-gray-500 hover:text-[#FF5733] hover:border-orange-200 hover:scale-105 transition-all z-10"
                >
                    <i className="fas fa-chevron-right text-sm"></i>
                </button>

                {/* Dot indicators */}
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
                    {SLIDES.map((_, i) => (
                        <button
                            key={i}
                            onClick={() => goTo(i)}
                            className={`transition-all duration-400 rounded-full ${
                                i === current
                                    ? 'w-8 h-2 bg-[#FF5733]'
                                    : 'w-2 h-2 bg-gray-300 hover:bg-gray-400'
                            }`}
                        ></button>
                    ))}
                </div>
            </div>

            {/* Category Pills */}
            <div className="bg-white border-t border-gray-100 shadow-sm">
                <div className="container mx-auto px-6 py-4">
                    <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
                        <span className="text-[11px] font-['Lexend'] font-600 text-gray-400 uppercase tracking-widest flex-shrink-0">Danh mục:</span>
                        {CATEGORIES.map((cat, i) => (
                            <Link
                                key={i}
                                to="/menu"
                                className="flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-full bg-gray-50 hover:bg-orange-50 border border-gray-100 hover:border-orange-200 text-[13px] font-['Lexend'] font-500 text-gray-600 hover:text-[#FF5733] transition-all duration-200 hover:-translate-y-0.5"
                            >
                                <span>{cat.icon}</span>
                                <span>{cat.label}</span>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default BannerSlider;
