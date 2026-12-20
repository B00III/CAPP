import React from 'react';
import { canAccessPage } from '../../utils/roleUtils';

export const ProtectedRoute = ({ user, pageName, children, fallback }) => {
  if (!user) {
    return fallback || null;
  }

  if (pageName && !canAccessPage(user, pageName)) {
    return (
      <div className="p-8 bg-red-50 border-2 border-red-200 rounded-3xl text-center">
        <h3 className="text-xl font-bold text-red-800">Access Restricted</h3>
        <p className="text-sm text-red-600 mt-2">
          Your account role ({user.role}) does not have permission to view this section.
        </p>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
