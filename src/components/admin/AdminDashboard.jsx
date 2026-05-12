import React, { useState, useEffect } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler, Legend } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { API_URL } from '../../api/api';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler, Legend);

const AdminDashboard = () => {
    const [stats, setStats] = useState({
        today_revenue: 0,
        total_revenue: 0,
        new_orders: 0,
        processing_orders: 0,
        total_products: 0,
        total_users: 0,
        pending_reviews: 0,
    });
    const [chartData, setChartData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [recentOrders, setRecentOrders] = useState([]);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);

            // 1. Stats summary
            const summaryRes = await fetch(`${API_URL}/admin/stats/summary`, {
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const summaryData = await summaryRes.json();
            if (!summaryData.error) setStats(summaryData);

            // 2. Revenue chart
            const revenueRes = await fetch(`${API_URL}/admin/stats/revenue`, {
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const revenueData = await revenueRes.json();

            if (!revenueData.error && Array.isArray(revenueData)) {
                // Fill 7 days
                const today = new Date();
                const days = [];
                for (let i = 6; i >= 0; i--) {
                    const d = new Date(today);
                    d.setDate(d.getDate() - i);
                    const key = d.toISOString().split('T')[0];
                    const found = revenueData.find(r => r.date && r.date.startsWith(key));
                    days.push({
                        label: `${d.getDate()}/${d.getMonth() + 1}`,
                        revenue: found ? Number(found.revenue) : 0
                    });
                }
                setChartData({
                    labels: days.map(d => d.label),
                    datasets: [{
                        label: 'Doanh thu (đ)',
                        data: days.map(d => d.revenue),
                        fill: true,
                        borderColor: '#ef4444',
                        backgroundColor: 'rgba(239, 68, 68, 0.07)',
                        tension: 0.4,
                        pointRadius: 5,
                        pointBackgroundColor: '#ef4444',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2,
                        pointHoverRadius: 7,
                    }]
                });
            }

            // 3. Recent orders
            const ordersRes = await fetch(`${API_URL}/admin/orders`, {
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const ordersData = await ordersRes.json();
            if (Array.isArray(ordersData)) {
                setRecentOrders(ordersData.slice(0, 5));
            }
        } catch (err) {
            console.error('Dashboard error:', err);
        } finally {
            setLoading(false);
        }
    };

    const statCards = [
        {
            title: 'Doanh thu hôm nay',
            value: `${(stats?.today_revenue || 0).toLocaleString()}đ`,
            sub: `Tổng: ${Number(stats?.total_revenue || 0).toLocaleString()}đ`,
            icon: 'fa-wallet',
            bg: 'bg-green-50',
            iconColor: 'text-green-500',
            border: 'border-green-100',
        },
        {
            title: 'Đơn hàng mới',
            value: stats?.new_orders || 0,
            sub: `Đang xử lý: ${stats?.processing_orders || 0}`,
            icon: 'fa-shopping-cart',
            bg: 'bg-blue-50',
            iconColor: 'text-blue-500',
            border: 'border-blue-100',
        },
        {
            title: 'Tổng sản phẩm',
            value: stats?.total_products || 0,
            sub: 'Trong thực đơn',
            icon: 'fa-hamburger',
            bg: 'bg-orange-50',
            iconColor: 'text-orange-500',
            border: 'border-orange-100',
        },
        {
            title: 'Khách hàng',
            value: stats?.total_users || 0,
            sub: `Chờ duyệt đánh giá: ${stats?.pending_reviews || 0}`,
            icon: 'fa-users',
            bg: 'bg-purple-50',
            iconColor: 'text-purple-500',
            border: 'border-purple-100',
        },
    ];

    const statusBadge = (status) => {
        const map = {
            pending: 'bg-yellow-100 text-yellow-700',
            confirmed: 'bg-blue-100 text-blue-700',
            preparing: 'bg-orange-100 text-orange-700',
            delivering: 'bg-purple-100 text-purple-700',
            completed: 'bg-green-100 text-green-700',
            cancelled: 'bg-red-100 text-red-700',
            'đang xử lý': 'bg-yellow-100 text-yellow-700',
        };
        const label = {
            pending: 'Chờ xác nhận',
            confirmed: 'Đã xác nhận',
            preparing: 'Đang chuẩn bị',
            delivering: 'Đang giao',
            completed: 'Hoàn thành',
            cancelled: 'Đã hủy',
            'đang xử lý': 'Chờ xác nhận',
        };
        return (
            <span className={`text-[9px] px-2 py-1 rounded-lg font-bold ${map[status] || 'bg-gray-100 text-gray-500'}`}>
                {label[status] || status}
            </span>
        );
    };

    if (loading && !chartData) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
                    <p className="text-gray-400 text-sm">Đang tải dữ liệu...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {statCards.map((card, idx) => (
                    <div
                        key={idx}
                        className={`bg-white p-6 rounded-[2rem] border ${card.border} shadow-sm hover:shadow-md transition-all group`}
                        style={{ animation: `fadeIn 0.4s ease ${idx * 0.08}s both` }}
                    >
                        <div className={`w-11 h-11 ${card.bg} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                            <i className={`fas ${card.icon} ${card.iconColor} text-lg`}></i>
                        </div>
                        <p className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1">{card.title}</p>
                        <h3 className="text-2xl font-black text-gray-800 leading-tight">{card.value}</h3>
                        <p className="text-[10px] text-gray-400 mt-1">{card.sub}</p>
                    </div>
                ))}
            </div>

            {/* Chart + Recent Orders Row */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* Revenue Chart */}
                <div className="xl:col-span-2 bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-3">
                        <div>
                            <h3 className="text-lg font-bold text-gray-800">Biểu đồ doanh thu</h3>
                            <p className="text-xs text-gray-400">7 ngày gần nhất</p>
                        </div>
                        <button
                            onClick={fetchDashboardData}
                            className="flex items-center gap-2 text-xs text-gray-400 hover:text-red-500 transition font-bold"
                        >
                            <i className="fas fa-sync-alt"></i> Làm mới
                        </button>
                    </div>

                    <div className="h-[280px] w-full">
                        {chartData ? (
                            <Line
                                data={chartData}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    plugins: {
                                        legend: { display: false },
                                        tooltip: {
                                            backgroundColor: '#1f2937',
                                            padding: 12,
                                            titleFont: { size: 13, weight: 'bold' },
                                            bodyFont: { size: 13 },
                                            displayColors: false,
                                            callbacks: {
                                                label: (ctx) => `Doanh thu: ${(ctx.parsed.y || 0).toLocaleString()}đ`
                                            }
                                        }
                                    },
                                    scales: {
                                        y: {
                                            beginAtZero: true,
                                            grid: { color: '#f3f4f6' },
                                            ticks: {
                                                font: { size: 11, weight: 'bold' },
                                                color: '#9ca3af',
                                                callback: (v) => v >= 1000000 ? (v / 1000000).toFixed(1) + 'M' : v >= 1000 ? (v / 1000) + 'K' : v
                                            }
                                        },
                                        x: {
                                            grid: { display: false },
                                            ticks: { font: { size: 11, weight: 'bold' }, color: '#9ca3af' }
                                        }
                                    }
                                }}
                            />
                        ) : (
                            <div className="flex items-center justify-center h-full text-gray-300">
                                <div className="text-center">
                                    <i className="fas fa-chart-line text-4xl mb-2"></i>
                                    <p className="text-sm">Chưa có dữ liệu doanh thu</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Recent Orders */}
                <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between mb-5">
                        <div>
                            <h3 className="text-lg font-bold text-gray-800">Đơn gần đây</h3>
                            <p className="text-xs text-gray-400">5 đơn hàng mới nhất</p>
                        </div>
                        <div className="w-8 h-8 bg-red-50 rounded-xl flex items-center justify-center">
                            <i className="fas fa-list text-red-400 text-sm"></i>
                        </div>
                    </div>

                    {recentOrders.length === 0 ? (
                        <div className="text-center py-10 text-gray-300">
                            <i className="fas fa-inbox text-4xl mb-2 block"></i>
                            <p className="text-sm">Chưa có đơn hàng</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {recentOrders.map((order) => (
                                <div key={order.order_id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl">
                                    <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                                        <i className="fas fa-shopping-bag text-red-400 text-xs"></i>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-xs text-gray-800 truncate">
                                            {order.customer_name || 'Khách'}
                                        </p>
                                        <p className="text-[10px] text-gray-400">
                                            #{order.order_number || order.order_id}
                                        </p>
                                    </div>
                                    <div className="text-right flex-shrink-0">
                                        <p className="font-black text-red-500 text-xs">
                                            {Number(order.total_amount || 0).toLocaleString()}đ
                                        </p>
                                        {statusBadge(order.status)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Quick Stats Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { icon: 'fa-clock', color: 'text-yellow-500', bg: 'bg-yellow-50', label: 'Chờ xác nhận', value: stats.new_orders },
                    { icon: 'fa-fire', color: 'text-orange-500', bg: 'bg-orange-50', label: 'Đang xử lý', value: stats.processing_orders },
                    { icon: 'fa-star', color: 'text-amber-500', bg: 'bg-amber-50', label: 'Chờ duyệt review', value: stats.pending_reviews },
                    { icon: 'fa-coins', color: 'text-green-500', bg: 'bg-green-50', label: 'Tổng doanh thu', value: `${Number(stats.total_revenue || 0).toLocaleString()}đ` },
                ].map((item, i) => (
                    <div key={i} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-3">
                        <div className={`w-9 h-9 ${item.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                            <i className={`fas ${item.icon} ${item.color} text-sm`}></i>
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] text-gray-400 font-bold leading-tight">{item.label}</p>
                            <p className="font-black text-gray-800 text-sm truncate">{item.value}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default AdminDashboard;
