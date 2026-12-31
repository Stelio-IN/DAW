import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Navigate } from "react-router-dom";
import { clearUser, getUser } from "../services/userStorage.js";

/**
 * AdminRoute protege rotas de admin
 */
const AdminRoute = ({ children }) => {
  const [state, setState] = useState("loading");
  useEffect(() => {
    const user = getUser();
    if (!user?.token) {
      setState("unauthorized");
      return;
    }
    const controller = new AbortController();
    const rejectSession = () => {
      if (controller.signal.aborted) return;
      if (user.tipo_usuario === "admin" && getUser()?.token === user.token) {
        clearUser();
      }
      setState("unauthorized");
    };
    fetch("http://localhost:3005/api/users/profile", {
      headers: { Authorization: `Bearer ${user.token}` },
      signal: controller.signal,
    }).then(async (response) => {
      if (response.status === 401 || response.status === 403) return rejectSession();
      if (!response.ok) throw new Error("Falha ao verificar a sessão.");
      const profile = await response.json();
      if (profile?.tipo_usuario !== "admin") return rejectSession();
      setState("authorized");
    }).catch((error) => {
      if (!controller.signal.aborted) {
        console.error(error);
        setState("error");
      }
    });
    return () => controller.abort();
  }, []);
  if (state === "loading") return <p role="status">A verificar sessão...</p>;
  if (state === "unauthorized") return <Navigate to="/login" replace />;
  if (state === "error") return <p role="alert">Não foi possível verificar a sessão. Recarregue a página.</p>;
  return children;
};

AdminRoute.propTypes = { children: PropTypes.node.isRequired };

export default AdminRoute;
