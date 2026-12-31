import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getUser } from "../services/userStorage.js";

/**
 * PrivateRoute protege rotas de usuário logado
 * Recebe `children` que é o componente da rota
 */
const PrivateRoute = ({ children }) => {
  const user = getUser();
  const location = useLocation();

  if (!user?.token) {
    // Se não estiver logado, redireciona para login
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
};

export default PrivateRoute;
