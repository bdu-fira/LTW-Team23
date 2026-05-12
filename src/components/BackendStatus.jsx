import React, { useState, useEffect } from 'react';
import api, { API_URL } from '../api/api';

const BackendStatus = () => {
    const [status, setStatus] = useState('checking'); // checking, online, offline
    const [showModal, setShowModal] = useState(false);
    const [newUrl, setNewUrl] = useState(localStorage.getItem('BACKEND_URL') || '');
    const [currentUrl, setCurrentUrl] = useState(API_URL);

    const checkConnection = async () => {
        setStatus('checking');
        try {
            const res = await api.test();
            if (res && !res.error) {
                setStatus('online');
            } else {
                setStatus('offline');
            }
        } catch (e) {
            setStatus('offline');
        }
    };

    useEffect(() => {
        checkConnection();
        // Check every 30 seconds
        const interval = setInterval(checkConnection, 30000);
        return () => clearInterval(interval);
    }, []);

    const handleSave = () => {
        if (newUrl.trim()) {
            localStorage.setItem('BACKEND_URL', newUrl.trim());
            window.location.reload(); // Reload to apply new URL
        }
    };

    const handleReset = () => {
        localStorage.removeItem('BACKEND_URL');
        window.location.reload();
    };

    return (
        <>
            {/* Floating Status Button */}
            <div 
                onClick={() => setShowModal(true)}
                className="fixed bottom-20 right-4 z-50 cursor-pointer group"
                title="Kiểm tra kết nối Backend"
            >
                <div className={`w-4 h-4 rounded-full border-2 border-white shadow-lg ${
                    status === 'online' ? 'bg-green-500 shadow-green-200' : 
                    status === 'offline' ? 'bg-red-500 shadow-red-200 animate-pulse' : 'bg-gray-400'
                }`}></div>
                <span className="absolute right-6 top-1/2 -translate-y-1/2 bg-black/80 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {status === 'online' ? 'Backend Kết nối' : status === 'offline' ? 'Mất kết nối' : 'Đang kiểm tra...'}
                </span>
            </div>

            {/* Diagnostics Modal */}
            {showModal && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold text-gray-800">Cấu hình Kết nối</h3>
                                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                                    <p className="text-xs text-gray-500 mb-1">Link Backend đang dùng:</p>
                                    <code className="text-sm font-mono text-blue-600 break-all">{currentUrl}</code>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2 italic">Dán link mới vào đây (nếu bị lỗi):</label>
                                    <input 
                                        type="text" 
                                        placeholder="https://...pinggy-free.link"
                                        className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                                        value={newUrl}
                                        onChange={(e) => setNewUrl(e.target.value)}
                                    />
                                    <p className="mt-2 text-[11px] text-gray-500 font-medium">Lưu ý: Sau khi lưu, trang web sẽ tự động tải lại.</p>
                                </div>

                                <div className="flex gap-3 pt-2">
                                    <button 
                                        onClick={handleSave}
                                        className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-colors shadow-lg shadow-red-100"
                                    >
                                        Lưu link mới
                                    </button>
                                    <button 
                                        onClick={handleReset}
                                        className="px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold rounded-xl transition-colors"
                                        title="Sử dụng link mặc định trong code"
                                    >
                                        Mặc định
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default BackendStatus;
