import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';
import NotificationToast from '../Common/NotificationToast';
import { Box, Container, useMediaQuery, useTheme } from '@mui/material';
import { motion, AnimatePresence } from 'framer-motion';

const Layout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { user } = useAuthStore();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const location = useLocation();
  const navigate = useNavigate();

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close sidebar on route change
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location]);

  // Toggle sidebar
  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // Check if current route is auth page
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Notification Toast Container */}
      <NotificationToast />

      {/* Navbar */}
      {!isAuthPage && (
        <Navbar 
          isScrolled={isScrolled} 
          onMenuClick={toggleSidebar} 
          user={user} 
        />
      )}

      {/* Sidebar for mobile */}
      <AnimatePresence>
        {isSidebarOpen && isMobile && !isAuthPage && (
          <motion.div
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            style={{ position: 'fixed', top: 0, left: 0, zIndex: 1200 }}
          >
            <Sidebar 
              isOpen={isSidebarOpen} 
              onClose={() => setIsSidebarOpen(false)} 
              user={user} 
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <Box 
        component="main" 
        sx={{
          flex: 1,
          pt: isAuthPage ? 0 : { xs: '56px', md: '64px' },
          pb: isMobile ? '60px' : 0,
          background: theme.palette.background.default
        }}
      >
        <Container maxWidth="xl" sx={{ px: { xs: 2, md: 3 } }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {children || <Outlet />}
            </motion.div>
          </AnimatePresence>
        </Container>
      </Box>

      {/* Mobile Navigation */}
      {!isAuthPage && isMobile && (
        <MobileNav user={user} />
      )}
    </Box>
  );
};

export default Layout;
