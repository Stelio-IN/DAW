import React, { createContext, useContext, useState, useEffect } from "react";

import { productKey } from "../pages/customer/customerDisplay.js";
import { isAuthenticated } from "../services/userStorage";
import { notify } from "../services/alerts";
import { useLocation, useNavigate } from "react-router-dom";

// Cria o contexto
const FavoritesContext = createContext();

// Hook personalizado para acessar o contexto
export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error("useFavorites deve ser usado dentro de um FavoritesProvider");
  }
  return context;
};

// Provider do contexto
export const FavoritesProvider = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [favorites, setFavorites] = useState(() => {
    // Tenta carregar favoritos do localStorage
    const savedFavorites = localStorage.getItem("favorites");
    return savedFavorites ? JSON.parse(savedFavorites) : [];
  });

  // Salva os favoritos no localStorage sempre que eles forem alterados
  useEffect(() => {
    localStorage.setItem("favorites", JSON.stringify(favorites));
  }, [favorites]);

  // Alternar entre adicionar/remover favoritos
  const toggleFavorite = (product) => {
    if (!isAuthenticated()) {
      notify("Inicie sessão para guardar artigos nos favoritos.");
      navigate("/login", { state: { from: location.pathname + location.search } });
      return;
    }
    const saved = favorites.some(item => productKey(item) === productKey(product));
    notify(saved ? "Artigo removido dos favoritos." : "Artigo guardado nos favoritos.", "success");
    setFavorites((prev) =>
      prev.some((item) => productKey(item) === productKey(product))
        ? prev.filter((item) => productKey(item) !== productKey(product))
        : [...prev, product] // Adiciona se não está nos favoritos
    );
  };

  return (
    <FavoritesContext.Provider value={{ favorites: isAuthenticated() ? favorites : [], toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
};
