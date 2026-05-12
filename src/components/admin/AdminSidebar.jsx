import React from 'react';

const AdminSidebar = ({ activeTab, setActiveTab, isOpen, setIsOpen }) => {
    const menuItems = [
        { id: 'overview', name: 'Tổng quan', icon: 'fa-chart-pie' },
        { id: 'orders', name: 'Đơn hàng', icon: 'fa-shopping-bag' },
        { id: 'products', name: 'Sản phẩm', icon: 'fa-hamburger' },
        { id: 'promotions', name: 'Khuyến mãi', icon: 'fa-ticket-alt' },
        { id: 'reviews', name: 'Đánh giá', icon: 'fa-star' },
        { id: 'users', name: 'Người dùng', icon: 'fa-users' },
    ];

    return (
        <>
            {/* Mobile Overlay */}
            {isOpen && (
                <div 
                    className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Sidebar Container */}
            <aside className={`
                fixed top-0 left-0 z-50 h-screen bg-white border-r border-gray-100 transition-transform duration-300 w-64
                ${isOpen ? 'translate-x-0' : '-translate-x-full'}
                md:translate-x-0 md:static
            `}>
                <div className="flex flex-col h-full">
                    {/* Logo Area */}
                    <div className="p-6 border-b border-gray-50 flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center shadow-lg shadow-red-200">
                                <i className="fas fa-utensils text-white"></i>
                            </div>
                            <span className="font-bold text-xl tracking-tight">Admin<span className="text-red-500">Fast</span></span>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="md:hidden text-gray-400">
                            <i className="fas fa-times"></i>
                        </button>
                    </div>

                    {/* Navigation Links */}
                    <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                        {menuItems.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => {
                                    setActiveTab(item.id);
                                    if (window.innerWidth < 768) setIsOpen(false);
                                }}
                                className={`
                                    w-full flex items-center space-x-3 px-4 py-3.5 rounded-2xl transition-all duration-200 group
                                    ${activeTab === item.id 
                                        ? 'bg-red-500 text-white shadow-lg shadow-red-100' 
                                        : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}
                                `}
                            >
                                <div className={`
                                    w-8 h-8 rounded-lg flex items-center justify-center transition-colors
                                    ${activeTab === item.id ? 'bg-white/20' : 'bg-gray-100 group-hover:bg-white'}
                                `}>
                                    <i className={`fas ${item.icon}`}></i>
                                </div>
                                <span className="font-semibold text-sm">{item.name}</span>
                                {activeTab === item.id && (
                                    <div className="ml-auto w-1.5 h-1.5 bg-white rounded-full animate-pulse"></div>
                                )}
                            </button>
                        ))}
                    </nav>

                    {/* Admin Profile Simple Footer */}
                    <div className="p-4 border-t border-gray-50 bg-gray-50/50">
                        <button 
                            onClick={() => window.location.href = '/'}
                            className="w-full flex items-center space-x-3 p-3 rounded-xl text-gray-400 hover:text-red-500 hover:bg-white transition-all"
                        >
                            <i className="fas fa-sign-out-alt"></i>
                            <span className="text-sm font-bold uppercase tracking-wider">Thoát Admin</span>
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
};

export default AdminSidebar;
