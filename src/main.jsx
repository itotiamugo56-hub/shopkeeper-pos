import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import './index.css';

// Set document title and meta based on branding
document.title = 'ShopKeeper POS - Complete Retail Management';

// Add console branding for developers
console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   ███████╗██╗  ██╗ ██████╗ ██████╗ ██╗  ██╗███████╗██████╗ ║
║   ██╔════╝██║  ██║██╔═══██╗██╔══██╗██║ ██╔╝██╔════╝██╔══██╗║
║   ███████╗███████║██║   ██║██████╔╝█████╔╝ █████╗  ██████╔╝║
║   ╚════██║██╔══██║██║   ██║██╔═══╝ ██╔═██╗ ██╔══╝  ██╔══██╗║
║   ███████║██║  ██║╚██████╔╝██║     ██║  ██╗███████╗██║  ██║║
║   ╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝     ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝║
║                                                           ║
║   Offline-First Point of Sale System                      ║
║   Version 6.0.0 | Production Ready                        ║
║   © 2026 ShopKeeper Systems                               ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
`);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);