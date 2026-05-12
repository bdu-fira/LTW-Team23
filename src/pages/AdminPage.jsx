import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminDashboard from '../components/admin/AdminDashboard';
import AdminOrders from '../components/admin/AdminOrders';
import AdminProducts from '../components/admin/AdminProducts';
import AdminPromotions from '../components/admin/AdminPromotions';
import AdminReviews from '../components/admin/AdminReviews';
import AdminUsers from '../components/admin/AdminUsers';
import NotificationDropdown from '../components/NotificationDropdown';

const AdminPage = () => {
    const { currentUser } = useAuth();
    const [activeTab, setActiveTab] = useState('overview');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    // Kiểm tra quyền Admin
    if (!currentUser || currentUser.role !== 'admin') {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
                <div className="bg-white rounded-[2rem] shadow-xl shadow-gray-200/50 p-10 text-center max-w-sm w-full border border-gray-100">
                    <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <i className="fas fa-shield-alt text-3xl text-red-500"></i>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">Truy cập bị chặn</h2>
                    <p className="text-gray-500 text-sm mb-8 leading-relaxed">
                        Khu vực này chỉ dành cho Quản trị viên. Vui lòng đăng nhập với tài khoản cấp cao để tiếp tục.
                    </p>
                    <Link to="/" className="block w-full bg-red-500 text-white px-6 py-4 rounded-2xl font-bold hover:bg-red-600 transition-all shadow-lg shadow-red-100 hover:shadow-red-200 active:scale-95">
                        Quay lại Trang chủ
                    </Link>
                </div>
            </div>
        );
    }

    // Hàm render nội dung theo Tab
    const renderContent = () => {
        switch (activeTab) {
            case 'overview': return <AdminDashboard />;
            case 'orders': return <AdminOrders />;
            case 'products': return <AdminProducts />;
            case 'promotions': return <AdminPromotions />;
            case 'reviews': return <AdminReviews />;
            case 'users': return <AdminUsers />;
            default: return <AdminDashboard />;
        }
    };

    return (
        <div className="min-h-screen bg-[#FDFDFD] flex overflow-hidden">
            {/* Sidebar Component */}
            <AdminSidebar 
                activeTab={activeTab} 
                setActiveTab={setActiveTab} 
                isOpen={isSidebarOpen} 
                setIsOpen={setIsSidebarOpen} 
            />

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col h-screen overflow-hidden">
                {/* Admin Header */}
                <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-6 shrink-0 relative z-30">
                    <div className="flex items-center space-x-4">
                        <button 
                            onClick={() => setIsSidebarOpen(true)}
                            className="w-10 h-10 md:hidden bg-gray-50 rounded-xl flex items-center justify-center text-gray-400"
                        >
                            <i className="fas fa-bars"></i>
                        </button>
                        <h1 className="text-xl font-bold text-gray-800 hidden md:block capitalize">
                            {activeTab === 'overview' ? 'Bảng điều khiển' : `Quản lý ${activeTab}`}
                        </h1>
                    </div>

                    <div className="flex items-center space-x-4">
                        {/* Notifications */}
                        <NotificationDropdown user={currentUser} />

                        {/* Admin Info */}
                        <div className="flex items-center space-x-3 bg-gray-50 py-1.5 pl-1.5 pr-4 rounded-2xl border border-gray-100">
                            <img 
                                src={currentUser.avatar || currentUser.avatar_url || `https://ui-avatars.com/api/?name=${currentUser.full_name}&background=ef4444&color=fff`} 
                                alt="Admin" 
                                className="w-8 h-8 rounded-xl object-cover"
                            />
                            <div className="hidden sm:block">
                                <p className="text-xs font-bold text-gray-800 leading-none mb-0.5">{currentUser.full_name}</p>
                                <p className="text-[10px] font-bold text-red-500 uppercase tracking-wider leading-none">Administrator</p>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Content Section */}
                <section className="flex-1 overflow-y-auto p-6 md:p-8 lg:p-10 custom-scrollbar">
                    <div className="max-w-7xl mx-auto">
                        {renderContent()}
                    </div>
                </section>
            </main>
        </div>
    );
};

export default AdminPage;
