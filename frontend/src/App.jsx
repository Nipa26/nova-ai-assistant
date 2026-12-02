import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import Auth from './components/auth/Auth';
import Dashboard from './components/dashboard/Dashboard';

function ProtectedRoute({ children }) {
    const token = localStorage.getItem('nova_token');

    return token ? children : <Navigate to="/login" replace />;
}

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="/login" element={<Auth />} />
                <Route path="/register" element={<Auth />} />

                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />
            </Routes>
        </BrowserRouter>
    );
}
