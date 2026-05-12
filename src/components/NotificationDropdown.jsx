import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api/api';
import { useSocket } from '../context/SocketContext';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

const NotificationDropdown = ({ user }) => {
    const [notifications, setNotifications] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);
    const socket = useSocket();

    const unreadCount = notifications.filter(n => n.status === 'unread').length;

    const fetchNotifications = async () => {
        if (!user) return;
        const data = await api.getNotifications(user.id);
        if (data && !data.error) {
            setNotifications(data);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, [user]);

    useEffect(() => {
        if (socket) {
            const handleUpdate = (data) => {
                console.log('[NOTIFICATION] Real-time refresh triggered', data);
                fetchNotifications();
            };
            socket.on('order_status_update', handleUpdate);
            socket.on('new_order', handleUpdate);
            return () => {
                socket.off('order_status_update', handleUpdate);
                socket.off('new_order', handleUpdate);
            };
        }
    }, [socket, user]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleMarkAsRead = async (id) => {
        // Tìm thông báo hiện tại
        const notif = notifications.find(n => n.id === id);
        if (!notif || notif.status === 'read') return;

        const res = await api.markNotificationRead(id);
        if (res.success) {
            setNotifications(notifications.map(n => n.id === id ? { ...n, status: 'read' } : n));
        }
    };

    const handleMarkAllRead = async () => {
        if (unreadCount === 0) return;
        const res = await api.markAllNotificationsRead(user.id);
        if (res.success) {
            setNotifications(notifications.map(n => ({ ...n, status: 'read' })));
        }
    };

    const formatTime = (dateStr) => {
        try {
            // Backend trả về string ISO hoặc format MySQL
            const date = new Date(dateStr);
            if (isNaN(date.getTime())) return dateStr;
            return format(date, 'HH:mm - dd/MM/yyyy', { locale: vi });
        } catch (e) {
            return dateStr;
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-2 hover:bg-gray-100 rounded-full transition-all focus:outline-none active:scale-90"
            >
                <i className="fas fa-bell text-xl text-gray-700"></i>
                {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 bg-red-600 text-white text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center border-2 border-white shadow-sm animate-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-3 w-80 md:w-96 bg-white rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.15)] border border-gray-100 z-[100] overflow-hidden flex flex-col transform origin-top-right transition-all">
                    <div className="px-6 py-4 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
                        <h3 className="font-black text-gray-900 text-lg">Thông báo</h3>
                        {unreadCount > 0 && (
                            <button 
                                onClick={handleMarkAllRead}
                                className="text-xs text-blue-600 hover:text-blue-800 font-bold transition-colors"
                            >
                                Đọc tất cả
                            </button>
                        )}
                    </div>

                    <div className="max-h-[420px] overflow-y-auto custom-scrollbar">
                        {notifications.length === 0 ? (
                            <div className="py-16 px-6 text-center flex flex-col items-center">
                                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4 text-gray-300">
                                    <i className="fas fa-bell-slash text-3xl"></i>
                                </div>
                                <p className="text-gray-500 font-bold whitespace-pre-wrap text-sm px-4">
                                    Bạn chưa có thông báo nào mới
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-gray-50">
                                {notifications.map((notif) => (
                                    <div 
                                        key={notif.id}
                                        className={`px-6 py-4 flex gap-4 hover:bg-gray-50 transition-all cursor-pointer group ${notif.status === 'unread' ? 'bg-blue-50/30' : ''}`}
                                        onClick={() => handleMarkAsRead(notif.id)}
                                    >
                                        <div className="flex-shrink-0 mt-1">
                                            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 ${notif.status === 'unread' ? 'bg-blue-100 text-blue-600 shadow-sm' : 'bg-gray-100 text-gray-400'}`}>
                                                <i className={`fas ${
                                                    notif.message.toLowerCase().includes('hủy') ? 'fa-times-circle text-red-500' : 
                                                    notif.message.toLowerCase().includes('hoàn thành') ? 'fa-check-double text-green-500' :
                                                    notif.message.toLowerCase().includes('mới') ? 'fa-shopping-basket text-orange-500' :
                                                    'fa-info-circle text-blue-500'
                                                }`}></i>
                                            </div>
                                        </div>
                                        <div className="flex-grow min-w-0">
                                            <p className={`text-sm leading-relaxed mb-1 ${notif.status === 'unread' ? 'text-gray-900 font-bold' : 'text-gray-600'}`}>
                                                {notif.message}
                                            </p>
                                            <div className="flex items-center gap-2">
                                                <i className="far fa-clock text-[10px] text-gray-400"></i>
                                                <span className="text-[11px] text-gray-400 font-medium">
                                                    {formatTime(notif.created_at)}
                                                </span>
                                            </div>
                                        </div>
                                        {notif.status === 'unread' && (
                                            <div className="flex-shrink-0 flex items-center">
                                                <div className="w-2 h-2 bg-blue-600 rounded-full shadow-[0_0_8px_rgba(37,99,235,0.5)]"></div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {notifications.length > 0 && (
                        <div className="p-4 border-t border-gray-50 bg-white">
                            <button className="w-full py-3 bg-gray-50 hover:bg-gray-100 text-gray-900 text-xs font-black rounded-2xl transition-all border border-gray-100 active:scale-95 uppercase tracking-wider">
                                Xem tất cả thông báo
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default NotificationDropdown;
