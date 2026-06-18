import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

const PublicRoute = ({ user, children }) => {
  if (user) {
    // If user is authenticated, redirect to home
    return <Navigate to="/" replace />;
  }

  return children ? children : <Outlet />;
};

export default PublicRoute;
