import React, { useState, useEffect } from 'react';
import api from '../api/api';

const KhuyenMaiPage = () => {
    const [promos, setPromos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [copiedCode, setCopiedCode] = useState('');
    const [countdown, setCountdown] = useState({ days: '00', hours: '00', minutes: '00', seconds: '00' });

    useEffect(() => {
        loadPromos();
        const tick = () => {
            const now = new Date();
            const sunday = new Date(now);
            sunday.setDate(now.getDate() + (7 - now.getDay()));
            sunday.setHours(23, 59, 59, 0);
            const diff = Math.max(0, sunday - now);
            const d = Math.floor(diff / 86400000);
            const h = Math.floor((diff % 86400000) / 3600000);
            const m = Math.floor((diff % 3600000) / 60000);
            const s = Math.floor((diff % 60000) / 1000);
            setCountdown({
                days: String(d).padStart(2, '0'),
                hours: String(h).padStart(2, '0'),
                minutes: String(m).padStart(2, '0'),
                seconds: String(s).padStart(2, '0')
            });
        };
        tick();
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, []);

    const loadPromos = async () => {
        setLoading(true);
        try {
            const data = await api.getPromotions();
            setPromos(Array.isArray(data) ? data : []);
        } catch {
            setPromos([]);
        } finally {
            setLoading(false);
        }
    };

    const copyCode = (code) => {
        navigator.clipboard.writeText(code).catch(() => {});
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(''), 2000);
    };

    return (
        <div className="min-h-screen pb-20" style={{ backgroundColor: '#f0f9ff' }}>
            {/* Header */}
            <section className="relative py-24 text-center overflow-hidden">
                <div className="absolute inset-0 opacity-20">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[120px]"></div>
                </div>
                <div className="relative z-10 max-w-4xl mx-auto px-6 animate-fadeIn">
                    <span className="text-[11px] font-black text-[#0ea5e9] uppercase tracking-[0.4em] mb-6 block">Exclusive Deals</span>
                    <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tighter text-[#0f172a]">ƯU ĐÃI <span className="text-[#0ea5e9]">ĐẶC QUYỀN</span></h1>
                    <p className="text-[#0f172a]/40 text-lg max-w-2xl mx-auto font-medium">Săn ngay các mã giảm giá cực khủng dành riêng cho thành viên của FastFood Pro.</p>

                    {/* Countdown */}
                    <div className="mt-12 inline-flex items-center gap-8 glass-premium rounded-[2.5rem] px-10 py-6 border-white shadow-xl">
                        <div className="hidden md:block">
                            <p className="text-[10px] font-black text-[#0f172a]/30 uppercase tracking-[0.2em] mb-1">Thời gian còn lại</p>
                            <p className="text-xs font-bold text-[#0ea5e9]">KẾT THÚC VÀO CUỐI TUẦN</p>
                        </div>
                        <div className="flex items-center gap-4">
                            {[
                                { val: countdown.days, label: 'Ngày' },
                                { val: countdown.hours, label: 'Giờ' },
                                { val: countdown.minutes, label: 'Phút' },
                                { val: countdown.seconds, label: 'Giây' },
                            ].map((item, i) => (
                                <React.Fragment key={i}>
                                    <div className="text-center min-w-[50px]">
                                        <div className="text-3xl font-black text-[#0f172a] tracking-tighter">{item.val}</div>
                                        <div className="text-[9px] font-black text-[#0f172a]/20 uppercase tracking-widest mt-1">{item.label}</div>
                                    </div>
                                    {i < 3 && <div className="h-8 w-px bg-[#0f172a]/5"></div>}
                                </React.Fragment>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Promo Cards */}
            <section className="max-w-7xl mx-auto px-6 py-12 animate-slideUp">
                <div className="flex flex-col md:flex-row items-center justify-between mb-12 gap-4">
                    <div className="space-y-1 text-center md:text-left">
                        <span className="text-[10px] font-black text-[#0ea5e9] uppercase tracking-[0.3em]">Promotion List</span>
                        <h2 className="text-3xl md:text-4xl font-black text-[#0f172a] tracking-tighter">
                            CHƯƠNG TRÌNH ĐANG DIỄN RA
                        </h2>
                    </div>
                    <span className="px-5 py-2 rounded-full glass-premium text-[10px] font-black text-[#0f172a]/40 uppercase tracking-widest border-white">
                        {promos.length} ưu đãi hiện có
                    </span>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="glass-premium h-[300px] rounded-[2.5rem] animate-pulse border-white"></div>
                        ))}
                    </div>
                ) : promos.length === 0 ? (
                    <div className="text-center py-32 glass-premium rounded-[3rem] border-white border-dashed">
                        <i className="fas fa-ticket-alt text-6xl text-[#0f172a]/10 mb-6 block"></i>
                        <h3 className="text-xl font-black text-[#0f172a] mb-2 uppercase tracking-tighter">TẠM THỜI CHƯA CÓ ƯU ĐÃI</h3>
                        <p className="text-sm text-[#0f172a]/30 font-medium">Chúng tôi sẽ quay lại sớm với những món quà bất ngờ!</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {promos.map((promo, idx) => {
                            const isCopied = copiedCode === promo.promo_code;
                            const discountText = promo.discount_type === 'percentage'
                                ? `${promo.discount_value}% OFF`
                                : `${(Number(promo.discount_value) / 1000).toFixed(0)}K OFF`;

                            return (
                                <div key={promo.promo_id || idx} className="group glass-premium rounded-[2.5rem] overflow-hidden border-white hover:border-[#0ea5e9]/30 transition-all duration-500 hover:shadow-2xl hover:-translate-y-2">
                                    {/* Top Section */}
                                    <div className="fast-food-gradient p-10 text-white text-center relative overflow-hidden">
                                        <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
                                        <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-black/5 rounded-full blur-2xl"></div>
                                        
                                        <p className="text-5xl font-black relative z-10 tracking-tighter">{discountText}</p>
                                        <p className="text-[10px] font-black opacity-60 uppercase tracking-[0.3em] mt-2 relative z-10">Limited Time Offer</p>
                                    </div>

                                    {/* Body Section */}
                                    <div className="p-8">
                                        <div className="flex items-start justify-between mb-6">
                                            <div className="space-y-1">
                                                <h4 className="text-2xl font-black text-[#0f172a] tracking-tight">{promo.promo_code}</h4>
                                                <p className="text-[#0f172a]/40 text-sm font-medium line-clamp-2">{promo.description}</p>
                                            </div>
                                            <div className="w-12 h-12 rounded-2xl bg-[#0f172a]/5 flex items-center justify-center border border-[#0f172a]/5">
                                                <i className="fas fa-gift text-[#0f172a]/20 text-xl"></i>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 mb-8">
                                            <div className="bg-[#0f172a]/5 rounded-2xl p-3 border border-[#0f172a]/5">
                                                <p className="text-[8px] font-black text-[#0f172a]/20 uppercase tracking-widest mb-1">Đơn tối thiểu</p>
                                                <p className="text-xs font-black text-[#0f172a]/80">{(Number(promo.min_order_amount || 0) / 1000).toFixed(0)}K VNĐ</p>
                                            </div>
                                            <div className="bg-[#0f172a]/5 rounded-2xl p-3 border border-[#0f172a]/5">
                                                <p className="text-[8px] font-black text-[#0f172a]/20 uppercase tracking-widest mb-1">Hết hạn</p>
                                                <p className="text-xs font-black text-[#0f172a]/80">
                                                    {promo.expiry_date
                                                        ? new Date(promo.expiry_date).toLocaleDateString('vi-VN')
                                                        : 'Vĩnh viễn'}
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => copyCode(promo.promo_code)}
                                            className={`w-full py-4 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] transition-all duration-300 flex items-center justify-center gap-3 ${
                                                isCopied
                                                    ? 'bg-green-500 text-white shadow-[0_10px_20px_rgba(34,197,94,0.3)]'
                                                    : 'bg-[#0f172a]/5 text-[#0f172a]/40 border border-[#0f172a]/10 hover:bg-[#0ea5e9] hover:text-white hover:border-transparent'
                                            }`}
                                        >
                                            <i className={`fas ${isCopied ? 'fa-check' : 'fa-copy'} text-xs`}></i>
                                            {isCopied ? 'ĐÃ SAO CHÉP!' : 'SAO CHÉP MÃ ƯU ĐÃI'}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
};

export default KhuyenMaiPage;
