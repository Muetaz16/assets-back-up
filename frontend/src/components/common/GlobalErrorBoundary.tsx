import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class GlobalErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[Uncaught Error]:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      const isRtl = localStorage.getItem('i18nextLng') === 'ar';

      return (
        <div style={{
          minHeight: '100vh',
          backgroundColor: '#f8fafc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          fontFamily: 'sans-serif'
        }}>
          <div style={{
            maxWidth: '400px',
            width: '100%',
            backgroundColor: 'white',
            borderRadius: '24px',
            padding: '40px',
            textAlign: 'center',
            boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)'
          }}>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '16px' }}>
              {isRtl ? 'عذراً! حدث خطأ ما' : 'Oops! Something went wrong'}
            </h1>
            
            <p style={{ color: '#64748b', marginBottom: '32px' }}>
              {isRtl 
                ? 'لقد واجه النظام خطأً غير متوقع. يرجى محاولة إعادة تحميل الصفحة.' 
                : "The system encountered an unexpected error. Please try reloading the page."}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button
                onClick={this.handleReset}
                style={{
                  width: '100%',
                  backgroundColor: '#0f172a',
                  color: 'white',
                  padding: '16px',
                  borderRadius: '12px',
                  fontWeight: 'bold',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                {isRtl ? 'إعادة تحميل النظام' : 'Reload System'}
              </button>
              
              <button
                onClick={this.handleGoHome}
                style={{
                  width: '100%',
                  backgroundColor: 'white',
                  color: '#475569',
                  padding: '16px',
                  borderRadius: '12px',
                  fontWeight: 'bold',
                  border: '1px solid #e2e8f0',
                  cursor: 'pointer'
                }}
              >
                {isRtl ? 'العودة للرئيسية' : 'Go to Dashboard'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default GlobalErrorBoundary;
