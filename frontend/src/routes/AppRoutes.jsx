import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from '@/components/layout/Layout';
import PageLoader from '@/components/ui/PageLoader';
import ProtectedRoute from './ProtectedRoute';

// Every page is lazy-loaded, so the heavy 3D / WebGL code only downloads on the pages that use it.
const page = (loader) => lazy(loader);
const Home = page(() => import('@/pages/public/Home'));
const Spaces = page(() => import('@/pages/public/Spaces'));
const Menu = page(() => import('@/pages/public/Menu'));
const Memberships = page(() => import('@/pages/public/Memberships'));
const Events = page(() => import('@/pages/public/Events'));
const Blog = page(() => import('@/pages/public/Blog'));
const Gallery = page(() => import('@/pages/public/Gallery'));
const About = page(() => import('@/pages/public/About'));
const Contact = page(() => import('@/pages/public/Contact'));
const NotFound = page(() => import('@/pages/public/NotFound'));

const Login = page(() => import('@/pages/auth/Login'));
const ForgotPassword = page(() => import('@/pages/auth/ForgotPassword'));
const ResetPassword = page(() => import('@/pages/auth/ResetPassword'));

const Dashboard = page(() => import('@/pages/member/Dashboard'));
const BookSeat = page(() => import('@/pages/member/BookSeat'));
const MyBookings = page(() => import('@/pages/member/MyBookings'));
const Rewards = page(() => import('@/pages/member/Rewards'));
const Profile = page(() => import('@/pages/member/Profile'));

const AdminDashboard = page(() => import('@/pages/admin/AdminDashboard'));
const AdminBookings = page(() => import('@/pages/admin/AdminBookings'));
const AdminSpaces = page(() => import('@/pages/admin/AdminSpaces'));
const AdminUsers = page(() => import('@/pages/admin/AdminUsers'));
const AdminContent = page(() => import('@/pages/admin/AdminContent'));
const AdminReports = page(() => import('@/pages/admin/AdminReports'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<Layout />}>
          {/* PUBLIC */}
          <Route index element={<Home />} />
          <Route path="spaces" element={<Spaces />} />
          <Route path="menu" element={<Menu />} />
          <Route path="memberships" element={<Memberships />} />
          <Route path="events" element={<Events />} />
          <Route path="blog" element={<Blog />} />
          <Route path="gallery" element={<Gallery />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />

          {/* AUTH */}
          <Route path="login" element={<Login />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />

          {/* MEMBER (logged in) */}
          <Route element={<ProtectedRoute />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="book" element={<BookSeat />} />
            <Route path="my-bookings" element={<MyBookings />} />
            <Route path="rewards" element={<Rewards />} />
            <Route path="profile" element={<Profile />} />
          </Route>

          {/* ADMIN (role-gated) */}
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="admin" element={<AdminDashboard />} />
            <Route path="admin/bookings" element={<AdminBookings />} />
            <Route path="admin/spaces" element={<AdminSpaces />} />
            <Route path="admin/users" element={<AdminUsers />} />
            <Route path="admin/content" element={<AdminContent />} />
            <Route path="admin/reports" element={<AdminReports />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
