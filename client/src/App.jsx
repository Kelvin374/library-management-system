import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ReadingListProvider } from './context/ReadingListContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './HomePage';
import BookDetail from './BookDetail';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SpaceBookingPage from './pages/SpaceBookingPage';
import ReadingListPage from './pages/ReadingListPage';
import AdminBorrowRequestsPage from './pages/AdminBorrowRequestsPage';
import AdminBookingsPage from './pages/AdminBookingsPage';

export default function App() {
  return (
    <ReadingListProvider>
      <div className="app-container">
        <Navbar />

        <main className="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/books/:id" element={<BookDetail />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/reading-list" element={<ReadingListPage />} />
            <Route
              path="/space-booking"
              element={
                <ProtectedRoute>
                  <SpaceBookingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['LIBRARIAN']}>
                  <Navigate to="/admin/borrow-requests" replace />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/borrow-requests"
              element={
                <ProtectedRoute allowedRoles={['LIBRARIAN']}>
                  <AdminBorrowRequestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/bookings"
              element={
                <ProtectedRoute allowedRoles={['LIBRARIAN']}>
                  <AdminBookingsPage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </main>

        <footer className="app-footer">
          <div className="footer-content">
            <p>&copy; {new Date().getFullYear()} Library Management System. All rights reserved.</p>
          </div>
        </footer>
      </div>
    </ReadingListProvider>
  );
}
