import React from 'react';
import { AlertTriangle, RefreshCw, LayoutGrid } from 'lucide-react';

export default class StoryboardErrorBoundary extends React.Component<
  { children?: React.ReactNode; title?: string; onReset?: () => void; onSwitchToGrid?: () => void },
  { hasError: boolean; error: any; errorInfo: any }
> {
    constructor(props: any) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error: any) {
        return { hasError: true, error };
    }

    componentDidCatch(error: any, errorInfo: any) {
        console.error('Storyboard View Error Boundary caught an error:', error, errorInfo);
        this.setState({ errorInfo });
    }

    handleReset = () => {
        this.setState({ hasError: false, error: null, errorInfo: null });
        if (this.props.onReset) {
            this.props.onReset();
        }
    };

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '48px 24px',
                    height: '100%',
                    minHeight: '320px',
                    backgroundColor: '#0b1120',
                    color: '#f8fafc',
                    textAlign: 'center'
                }}>
                    <div style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '12px',
                        backgroundColor: 'rgba(239, 68, 68, 0.12)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '16px',
                        color: '#ef4444'
                    }}>
                        <AlertTriangle size={28} />
                    </div>
                    <h3 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 8px 0', color: '#f1f5f9' }}>
                        {this.props.title || 'View Encountered an Error'}
                    </h3>
                    <p style={{ fontSize: '13px', color: '#94a3b8', maxWidth: '480px', margin: '0 0 20px 0', lineHeight: 1.5 }}>
                        {this.state.error?.message || 'An unexpected error occurred while rendering this storyboard view.'}
                    </p>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                            onClick={this.handleReset}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '8px 16px',
                                borderRadius: '8px',
                                backgroundColor: '#1e293b',
                                color: '#f8fafc',
                                border: '1px solid #334155',
                                fontSize: '13px',
                                fontWeight: 500,
                                cursor: 'pointer'
                            }}
                        >
                            <RefreshCw size={14} />
                            Try Again
                        </button>
                        {this.props.onSwitchToGrid && (
                            <button
                                onClick={this.props.onSwitchToGrid}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '8px 16px',
                                    borderRadius: '8px',
                                    backgroundColor: '#0284c7',
                                    color: '#ffffff',
                                    border: 'none',
                                    fontSize: '13px',
                                    fontWeight: 500,
                                    cursor: 'pointer'
                                }}
                            >
                                <LayoutGrid size={14} />
                                Return to Grid
                            </button>
                        )}
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
