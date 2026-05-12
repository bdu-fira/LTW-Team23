import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { API_URL } from '../api/api';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
    const [socket, setSocket] = useState(null);
    const { currentUser } = useAuth();

    useEffect(() => {
        // Su dung API_URL tu api.js de dam bao dong bo voi REST API
        const newSocket = io(API_URL, {
            autoConnect: true,
            auth: {
                user_id: currentUser?.id
            }
        });

        setSocket(newSocket);

        newSocket.on('connect', () => {
            console.log('[SOCKET] Connected to server');
            if (currentUser) {
                newSocket.emit('register_user', { user_id: currentUser.id });
            }
        });

        newSocket.on('order_status_update', (data) => {
            console.log('[SOCKET] Order update received:', data);
            
            // Hien thi thong bao "premium"
            toast.success(
                (t) => (
                    <div className="flex flex-col gap-1">
                        <span className="font-bold text-gray-900">🔔 Cập nhật đơn hàng</span>
                        <span className="text-sm text-gray-600">{data.message}</span>
                        <div className="mt-2 flex justify-end">
                            <button 
                                onClick={() => {
                                    toast.dismiss(t.id);
                                    // Co the navigate toi trang chi tiet don hang
                                    window.location.href = '/profile';
                                }}
                                className="px-3 py-1 bg-red-500 text-white text-xs rounded-full hover:bg-red-600 transition-colors"
                            >
                                Xem chi tiết
                            </button>
                        </div>
                    </div>
                ),
                {
                    duration: 6000,
                    position: 'top-right',
                    style: {
                        borderRadius: '16px',
                        background: '#fff',
                        color: '#333',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                        padding: '16px',
                        minWidth: '320px',
                        border: '1px solid #f3f4f6'
                    },
                }
            );
        });

        newSocket.on('new_order', (data) => {
            console.log('[SOCKET] New order received:', data);
            toast.success(
                (t) => (
                    <div className="flex flex-col gap-1">
                        <span className="font-bold text-orange-600">🛒 Đơn hàng mới!</span>
                        <span className="text-sm text-gray-600">{data.message}</span>
                        <div className="mt-2 flex justify-end">
                            <button 
                                onClick={() => {
                                    toast.dismiss(t.id);
                                    window.location.href = '/admin';
                                }}
                                className="px-3 py-1 bg-orange-500 text-white text-xs rounded-full hover:bg-orange-600 transition-colors"
                            >
                                Xem ngay
                            </button>
                        </div>
                    </div>
                ),
                {
                    duration: 8000,
                    position: 'top-right',
                    style: {
                        borderRadius: '16px',
                        border: '1px solid #fed7aa',
                        background: '#fff7ed',
                        padding: '16px',
                        minWidth: '320px',
                    }
                }
            );
        });

        newSocket.on('disconnect', () => {
            console.log('[SOCKET] Disconnected from server');
        });

        return () => newSocket.close();
    }, [currentUser]);

    return (
        <SocketContext.Provider value={socket}>
            {children}
        </SocketContext.Provider>
    );
};
