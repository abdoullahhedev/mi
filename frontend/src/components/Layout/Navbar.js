import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { logout } from '../../utils/authUtils';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Badge,
  Box,
  useTheme,
  useMediaQuery,
  Menu,
  MenuItem,
  Avatar,
  Divider
} from '@mui/material';
import {
  Menu as MenuIcon,
  Notifications as NotificationsIcon,
  AccountCircle as AccountCircleIcon,
  Logout as LogoutIcon,
  Settings as SettingsIcon,
  Leaderboard as LeaderboardIcon,
  EmojiEvents as EmojiEventsIcon
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import XPIndicator from '../Gamification/XPIndicator';
import StreakIndicator from '../Gamification/StreakIndicator';

const Navbar = ({ isScrolled, onMenuClick, user }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [notificationAnchorEl, setNotificationAnchorEl] = useState(null);
  const { clearUser } = useAuthStore();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();

  const open = Boolean(anchorEl);
  const notificationOpen = Boolean(notificationAnchorEl);

  // Handle menu click
  const handleMenuClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleNotificationClick = (event) => {
    setNotificationAnchorEl(event.currentTarget);
  };

  const handleNotificationClose = () => {
    setNotificationAnchorEl(null);
  };

  // Handle logout
  const handleLogout = () => {
    logout();
    clearUser();
    handleMenuClose();
  };

  // Navigate to profile
  const handleProfile = () => {
    navigate('/profile');
    handleMenuClose();
  };

  // Navigate to settings
  const handleSettings = () => {
    navigate('/settings');
    handleMenuClose();
  };

  // Navigate to achievements
  const handleAchievements = () => {
    navigate('/achievements');
    handleMenuClose();
  };

  // Navigate to leaderboard
  const handleLeaderboard = () => {
    navigate('/leaderboard');
    handleMenuClose();
  };

  return (
    <AppBar
      position="fixed"
      sx={{
        background: isScrolled 
          ? 'rgba(255, 255, 255, 0.95)' 
          : 'transparent',
        backdropFilter: isScrolled ? 'blur(10px)' : 'none',
        boxShadow: isScrolled ? theme.shadows[4] : 'none',
        transition: 'all 0.3s ease',
        zIndex: theme.zIndex.drawer + 1
      }}
    >
      <Toolbar sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {/* Left side - Logo and menu */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {isMobile && (
            <IconButton 
              edge="start" 
              color="inherit" 
              aria-label="menu"
              onClick={onMenuClick}
              sx={{ color: isScrolled ? theme.palette.primary.main : 'white' }}
            >
              <MenuIcon />
            </IconButton>
          )}
          
          <Link to="/" style={{ textDecoration: 'none' }}>
            <Typography
              variant="h6"
              component="div"
              sx={{
                fontWeight: 800,
                fontSize: '1.5rem',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              LinguaLearn
            </Typography>
          </Link>
        </Box>

        {/* Right side - User info and actions */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {/* XP and Streak indicators (for authenticated users) */}
          {user && !isMobile && (
            <>
              <XPIndicator 
                xp={user.xp || 0} 
                level={user.level || 1} 
                xpForNextLevel={Math.floor(100 * Math.pow(1.5, (user.level || 1) - 1))} 
              />
              <StreakIndicator 
                currentStreak={user.streak?.current || 0} 
                longestStreak={user.streak?.longest || 0} 
              />
            </>
          )}

          {/* Notifications */}
          {user && (
            <>
              <IconButton 
                color="inherit" 
                onClick={handleNotificationClick}
                sx={{ color: isScrolled ? theme.palette.primary.main : 'white' }}
              >
                <Badge color="error" variant="dot">
                  <NotificationsIcon />
                </Badge>
              </IconButton>
              
              <Menu
                anchorEl={notificationAnchorEl}
                open={notificationOpen}
                onClose={handleNotificationClose}
                PaperProps={{
                  elevation: 0,
                  sx: {
                    overflow: 'visible',
                    filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
                    mt: 1.5,
                    '& .MuiAvatar-root': {
                      width: 32,
                      height: 32,
                      ml: -0.5,
                      mr: 1,
                    },
                    '&:before': {
                      content: '""',
                      display: 'block',
                      position: 'absolute',
                      top: 0,
                      right: 14,
                      width: 10,
                      height: 10,
                      bgcolor: 'background.paper',
                      transform: 'translateY(-50%) rotate(45deg)',
                      zIndex: 0,
                    },
                  },
                }}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              >
                <MenuItem onClick={handleNotificationClose}>
                  <Typography variant="body2">No new notifications</Typography>
                </MenuItem>
              </Menu>
            </>
          )}

          {/* User menu */}
          {user ? (
            <>
              <IconButton 
                edge="end" 
                aria-label="account of current user"
                aria-controls="primary-search-account-menu"
                aria-haspopup="true"
                onClick={handleMenuClick}
                color="inherit"
              >
                {user.profile?.avatar ? (
                  <Avatar 
                    src={user.profile.avatar} 
                    alt={user.profile.displayName || user.username}
                    sx={{ width: 40, height: 40 }}
                  />
                ) : (
                  <Avatar sx={{ width: 40, height: 40, bgcolor: theme.palette.primary.main }}>
                    {user.username?.charAt(0).toUpperCase()}
                  </Avatar>
                )}
              </IconButton>
              
              <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={handleMenuClose}
                PaperProps={{
                  elevation: 0,
                  sx: {
                    overflow: 'visible',
                    filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
                    mt: 1.5,
                    minWidth: 200,
                    '& .MuiAvatar-root': {
                      width: 32,
                      height: 32,
                      ml: -0.5,
                      mr: 1,
                    },
                    '&:before': {
                      content: '""',
                      display: 'block',
                      position: 'absolute',
                      top: 0,
                      right: 14,
                      width: 10,
                      height: 10,
                      bgcolor: 'background.paper',
                      transform: 'translateY(-50%) rotate(45deg)',
                      zIndex: 0,
                    },
                  },
                }}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              >
                <MenuItem sx={{ pointerEvents: 'none' }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                    <Typography variant="subtitle1" fontWeight={600}>
                      {user.profile?.displayName || user.username}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Level {user.level || 1}
                    </Typography>
                  </Box>
                </MenuItem>
                
                <Divider />
                
                <MenuItem onClick={handleProfile}>
                  <AccountCircleIcon sx={{ mr: 2, color: theme.palette.text.secondary }} />
                  <Typography variant="body2">Profile</Typography>
                </MenuItem>
                
                <MenuItem onClick={handleAchievements}>
                  <EmojiEventsIcon sx={{ mr: 2, color: theme.palette.text.secondary }} />
                  <Typography variant="body2">Achievements</Typography>
                </MenuItem>
                
                <MenuItem onClick={handleLeaderboard}>
                  <LeaderboardIcon sx={{ mr: 2, color: theme.palette.text.secondary }} />
                  <Typography variant="body2">Leaderboard</Typography>
                </MenuItem>
                
                <MenuItem onClick={handleSettings}>
                  <SettingsIcon sx={{ mr: 2, color: theme.palette.text.secondary }} />
                  <Typography variant="body2">Settings</Typography>
                </MenuItem>
                
                <Divider />
                
                <MenuItem onClick={handleLogout}>
                  <LogoutIcon sx={{ mr: 2, color: theme.palette.error.main }} />
                  <Typography variant="body2" color="error">Logout</Typography>
                </MenuItem>
              </Menu>
            </>
          ) : (
            <>
              <Button 
                variant="text" 
                component={Link} 
                to="/login" 
                sx={{
                  color: isScrolled ? theme.palette.primary.main : 'white',
                  fontWeight: 600
                }}
              >
                Login
              </Button>
              <Button 
                variant="contained" 
                component={Link} 
                to="/register" 
                sx={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
                  fontWeight: 600
                }}
              >
                Get Started
              </Button>
            </>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
