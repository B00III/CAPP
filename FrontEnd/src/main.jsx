import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App.jsx';
import './index.css';
import { NotificationProvider } from './contexts/NotificationContext';
import { suppressNetworkErrors } from './utils/secureErrorHandler';

suppressNetworkErrors();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <NotificationProvider>
        <App />
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
              border: '1px solid #404040',
            },
            success: {
              style: {
                background: '#059669',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: '600',
                borderRadius: '12px',
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                border: '1px solid #047857',
              },
            },
            error: {
              style: {
                background: '#DC2626',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: '600',
                borderRadius: '12px',
                boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)',
                border: '1px solid #B91C1C',
              },
            },
          }}
        />
      </NotificationProvider>
    </BrowserRouter>
  </React.StrictMode>
);
