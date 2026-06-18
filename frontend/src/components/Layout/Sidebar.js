import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { logout } from '../../utils/authUtils';
import {
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Typography,
  Box,
  useTheme,
  Avatar
} from '@mui/material';
import {
  Home as HomeIcon,
  School as SchoolIcon,
  Book as BookIcon,
  Practice as PracticeIcon,
  History as HistoryIcon,
  EmojiEvents as EmojiEventsIcon,
  Leaderboard as LeaderboardIcon,
  Person as PersonIcon,
  Settings as SettingsIcon,
  Logout as LogoutIcon,
  Close as CloseIcon
} from '@mui/icons-material';
import { motion } from 'framer-motion';

const Sidebar = ({ isOpen, onClose, user }) => {
  const { clearUser } = useAuthStore();
  const theme = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  // Navigation items
  const navItems = [
    { text: 'Home', icon: <HomeIcon />, path: '/' },
    { text: 'Courses', icon: <SchoolIcon />, path: '/courses' },
    { text: 'My Lessons', icon: <BookIcon />, path: '/courses/my-courses' },
    { text: 'Practice', icon: <PracticeIcon />, path: '/practice' },
    { text: 'Review', icon: <HistoryIcon />, path: '/review' },
    { text: 'Progress', icon: <HistoryIcon />, path: '/progress' },
  ];

  const userItems = [
    { text: 'Achievements', icon: <EmojiEventsIcon />, path: '/achievements' },
    { text: 'Leaderboard', icon: <LeaderboardIcon />, path: '/leaderboard' },
    { text: 'Profile', icon: <PersonIcon />, path: '/profile' },
    { text: 'Settings', icon: <SettingsIcon />, path: '/settings' },
  ];

  // Handle logout
  const handleLogout = () => {
    logout();
    clearUser();
    onClose();
  };

  // Check if item is active
  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <Drawer
      variant="temporary"
      open={isOpen}
      onClose={onClose}
      ModalProps={{
        keepMounted: true,
      }}
      sx={{
        '& .MuiDrawer-paper': {
          width: 280,
          background: theme.palette.background.paper,
          borderRight: `1px solid ${theme.palette.divider}`,
        },
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Header */}
        <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6" fontWeight={700} color="primary">
              LinguaLearn
            </Typography>
            <CloseIcon onClick={onClose} sx={{ cursor: 'pointer', color: theme.palette.text.secondary }} />
          </Box>
          
          {/* User info */}
          {user && (
            <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
              {user.profile?.avatar ? (
                <Avatar src={user.profile.avatar} alt={user.profile.displayName || user.username} />
              ) : (
                <Avatar sx={{ bgcolor: theme.palette.primary.main }}>
                  {user.username?.charAt(0).toUpperCase()}
                </Avatar>
              )}
              <Box>
                <Typography variant="subtitle1" fontWeight={600}>
                  {user.profile?.displayName || user.username}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Level {user.level || 1}
                </Typography>
              </Box>
            </Box>
          )}
        </Box>

        {/* Navigation */}
        <Box sx={{ flex: 1, overflow: 'auto' }}>
          <List component="nav">
            {navItems.map((item) => (
              <ListItem
                key={item.text}
                button
                component={Link}
                to={item.path}
                onClick={onClose}
                selected={isActive(item.path)}
                sx={{
                  '&.Mui-selected': {
                    background: theme.palette.primary.light,
                    color: theme.palette.primary.main,
                    '& .MuiListItemIcon-root': {
                      color: theme.palette.primary.main,
                    },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36, color: isActive(item.path) ? theme.palette.primary.main : theme.palette.text.secondary }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.text} />
              </ListItem>
            ))}
          </List>

          <Divider sx={{ my: 1 }} />

          <List component="nav">
            {user && userItems.map((item) => (
              <ListItem
                key={item.text}
                button
                component={Link}
                to={item.path}
                onClick={onClose}
                selected={isActive(item.path)}
                sx={{
                  '&.Mui-selected': {
                    background: theme.palette.primary.light,
                    color: theme.palette.primary.main,
                    '& .MuiListItemIcon-root': {
                      color: theme.palette.primary.main,
                    },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36, color: isActive(item.path) ? theme.palette.primary.main : theme.palette.text.secondary }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.text} />
              </ListItem>
            ))}
          </List>

          {user && (
            <>
              <Divider sx={{ my: 1 }} />
              <ListItem button onClick={handleLogout} sx={{ color: theme.palette.error.main }}>
                <ListItemIcon sx={{ minWidth: 36 }}>
                  <LogoutIcon color="error" />
                </ListItemIcon>
                <ListItemText primary="Logout" primaryTypographyProps={{ color: 'error' }} />
              </ListItem>
            </>
          )}
        </Box>
      </Box>
    </Drawer>
  );
};

export default Sidebar;
