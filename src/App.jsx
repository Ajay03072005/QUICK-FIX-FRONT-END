import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { BookingProvider } from './context/BookingContext';
import { NotificationProvider } from './context/NotificationContext';
import { CityProvider } from './context/CityContext';
import AppErrorBoundary from './components/common/AppErrorBoundary';
import AppRoutes from './routes/AppRoutes';

function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <CityProvider>
          <AuthProvider>
            <BookingProvider>
              <NotificationProvider>
                <AppRoutes />
              </NotificationProvider>
            </BookingProvider>
          </AuthProvider>
        </CityProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}

export default App;
