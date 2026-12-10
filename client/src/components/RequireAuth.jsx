import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function RequireAuth({ children, redirectPath = '/admin/login' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [isValidating, setIsValidating] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const validateAuth = () => {
      setIsValidating(true);

      try {
        // Check for local token
        const token = localStorage.getItem('adminToken');

        if (token) {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
        }
      } catch (error) {
        setIsAuthenticated(false);
      } finally {
        setIsValidating(false);
      }
    };

    validateAuth();
  }, [navigate]);

  useEffect(() => {
    if (!isValidating && !isAuthenticated) {
      navigate(redirectPath, {
        replace: true,
        state: { from: location }
      });
    }
  }, [isValidating, isAuthenticated, navigate, redirectPath, location]);

  if (isValidating) {
    return (
      <div className="text-center padding-lg">
        <div className="spinner" />
        <p className="text-muted">Authenticating...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return children;
}