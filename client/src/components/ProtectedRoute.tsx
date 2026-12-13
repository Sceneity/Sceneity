import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import authService from '../services/authService';

/**
 * ProtectedRoute - Guards routes that require authentication
 * Redirects to /auth if user is not logged in
 * Preserves the attempted URL for redirect after login
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - The child components to render
 */
export default function ProtectedRoute({ children }: any) {
    const location = useLocation();
    const isAuthenticated = authService.isAuthenticated();

    if (!isAuthenticated) {
        // Redirect to auth page, preserving the attempted URL
        const redirect = `${location.pathname}${location.search || ''}`;
        return <Navigate to={`/auth?redirect=${encodeURIComponent(redirect)}`} state={{ from: location }} replace />;
    }

    return children;
}

/**
 * PublicOnlyRoute - For routes that should only be accessible when NOT logged in
 * Redirects to home if user is already logged in (e.g., auth page)
 */
export function PublicOnlyRoute({ children }: any) {
    const location = useLocation();
    const isAuthenticated = authService.isAuthenticated();

    if (isAuthenticated) {
        const query = new URLSearchParams(location.search);
        const queryRedirect = query.get('redirect') || query.get('returnTo');
        const stateRedirect = location.state?.from
            ? `${location.state.from.pathname || '/chat'}${location.state.from.search || ''}`
            : null;
        const redirect = [queryRedirect, stateRedirect].find((value) => (
            typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && value !== '/'
        )) || '/chat';

        return <Navigate to={redirect} replace />;
    }

    return children;
}
