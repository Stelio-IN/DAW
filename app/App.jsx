import { useLayoutEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import './src/index.css'; 
import { FavoritesProvider } from "./src/context/FavoritesContext.jsx";

// Componentes gerais
import Footer from './src/component/Footer.jsx'; 
import Nav from './src/component/Nav.jsx'; 
import AdminLayout from './src/component/AdminLayout.jsx'; 
import Carrinho from './src/pages/customer/Carrinho.jsx';
import Home from './src/pages/customer/Home.jsx'; 
import Login from './src/pages/customer/Login.jsx'; 
import SobreNos from './src/pages/customer/About.jsx'; 
import Lojas from './src/pages/customer/Lojas.jsx';
import Loja from './src/pages/customer/Loja.jsx'; 
import Detalhes from './src/pages/customer/DetalhesProduto.jsx'; 
import Pagamento from './src/pages/customer/Pay.jsx'; 
import Favorito from './src/pages/customer/Favorito.jsx'; 
import Historico from './src/pages/customer/HistoricoCompras.jsx'; 
import DetalheJibbitz from './src/pages/customer/DetalheJibbitz.jsx'; 
import LojaJibbitz from './src/pages/customer/LojaJibbitz.jsx'; 

//import Detalhes from './pages/Produto'; 


// Componentes para Admin
import AdminDetalheProduto from './src/pages/admin/AdminDetalheProduto.jsx';
import AdminPedidos from './src/pages/admin/AdminPedidos.jsx';
import AdminDashBoard from './src/pages/admin/AdminDashBoard.jsx';
import AdminDetalhePedido from './src/pages/admin/AdminDetalhePedido.jsx';
import AdminProduto from './src/pages/admin/AdminProdutos.jsx';
import AdminUsuarios from './src/pages/admin/AdminUsuarios.jsx';
import AdminDetalheUsuario from './src/pages/admin/AdminDetalheUsuario.jsx';
import AdminAdicionarProduto from './src/pages/admin/AdminAdicionarProduto.jsx'; 
import AdminGestaoEstoque from './src/pages/admin/AdminGestaoEstoque.jsx'; 
import AdminGerirEstoqueProduto from './src/pages/admin/AdminGerirEstoqueProduto.jsx'; 
import AdminAssociarProductColor from './src/pages/admin/AdminAssociarProductColor.jsx'; 
import AdminAssociarTamanho from './src/pages/admin/AdminAssociarTamanho.jsx'; 
import AdminAssociarImagem from './src/pages/admin/AdminAssociarImagem.jsx'; 
import AdminPromotion from './src/pages/admin/AdminPromotion.jsx'; 
import AdminJibbitz from './src/pages/admin/AdminJibbitz.jsx';
import AdminJibbitzForm from './src/pages/admin/AdminJibbitzForm.jsx';
import AdminJibbitzDetalhe from './src/pages/admin/AdminJibbitzDetalhe.jsx';
import AdminJibbitzStock from './src/pages/admin/AdminJibbitzStock.jsx';
import AdminJibbitzImagens from './src/pages/admin/AdminJibbitzImagens.jsx';
import AdminJibbitzCategorias from './src/pages/admin/AdminJibbitzCategorias.jsx';
import AdminJibbitzPromocoes from './src/pages/admin/AdminJibbitzPromocoes.jsx';
import AdminJibbitzVendas from './src/pages/admin/AdminJibbitzVendas.jsx';


import PrivateRoute from './src/component/PrivateRoute.jsx';
import AdminRoute from './src/component/AdminRoute.jsx';
import SystemAlert from './src/component/SystemAlert.jsx';
import Profile from './src/pages/Profile.jsx';
import { getUser } from './src/services/userStorage.js';
import './src/assets/style/storefront-responsive.css';
import './src/assets/style/customer.css';
import './src/assets/style/market.css';
import './src/assets/style/profile.css';
function MainApp() {
  const location = useLocation();

  // Verifica se estamos em uma rota de Admin
  const isAdminRoute = /^\/admin(?:\/|$)/i.test(location.pathname);
  const showStoreNavigation = !isAdminRoute && !/^\/login\/?$/i.test(location.pathname);
  const user = getUser();
  const hideFooter = /^\/(?:carrinho|pagamento)\/?$/i.test(location.pathname);

  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previousRestoration;
    };
  }, []);

  useLayoutEffect(() => {
    if (!isAdminRoute && !location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [location.key, location.hash, isAdminRoute]);

  if (!isAdminRoute && user?.token && user.tipo_usuario === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <div className={isAdminRoute ? "App admin-app" : "App storefront"}>
      {showStoreNavigation && <Nav />}

      <div style={{ display: 'flex', flexGrow: 1 }}>
        <main style={{ flexGrow: 1 }}>
          <Routes> 
            {/* Rotas públicas */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/perfil" element={<PrivateRoute><Profile /></PrivateRoute>} />
            <Route path="/sobre-nos" element={<SobreNos />} />
            <Route path="/lojas" element={<Lojas />} />
            <Route path="/loja" element={<Loja />} />
            <Route path="/jibbitz" element={<LojaJibbitz />} />
            <Route path="/produto/detalhes/:productID" element={<Detalhes />} />
            <Route path="/pesquisa" element={<Loja />} />
            <Route path="/jibbitz/detalhes/:jibbitzID" element={<DetalheJibbitz />} />
            <Route path="/favoritos" element={
              <PrivateRoute>
                <Favorito />
              </PrivateRoute>
            } />

            {/* Rotas privadas (usuário logado) */}
            <Route path="/carrinho" element={
              <PrivateRoute>
                <Carrinho />
              </PrivateRoute>
            } />
            <Route path="/pagamento" element={
              <PrivateRoute>
                <Pagamento />
              </PrivateRoute>
            } />
            <Route path="/minhasCompras" element={
              <PrivateRoute>
                <Historico />
              </PrivateRoute>
            } />

            {/* Rotas de admin protegidas */}
            <Route path="/admin" element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashBoard />} />
              <Route path="perfil" element={<Profile />} />
              <Route path="Pedidos" element={<AdminPedidos />} />
              <Route path="pedido/detalhe/:IdPedido?" element={<AdminDetalhePedido />} />
              <Route path="produtos" element={<AdminProduto />} />
              <Route path="produto/promotion" element={<AdminPromotion />} />
              <Route path="produto/adicionar" element={<AdminAdicionarProduto />} />
              <Route path="produto/associar-produto-cor" element={<AdminAssociarProductColor />} />
              <Route path="produto/associar-produto-imagem" element={<AdminAssociarImagem />} />
              <Route path="produto/associar-produto-tamanho" element={<AdminAssociarTamanho />} />
              <Route path="produto/detalhe/:IdProduto?" element={<AdminDetalheProduto />} />
              <Route path="usuarios" element={<AdminUsuarios />} />
              <Route path="usuario/detalhe" element={<AdminDetalheUsuario />} />
              <Route path="produto/estoque-visao-geral" element={<AdminGestaoEstoque />} />
              <Route path="produto/estoque-produto/:id" element={<AdminGerirEstoqueProduto />} />
              <Route path="jibbitz" element={<AdminJibbitz />} />
              <Route path="jibbitz/adicionar" element={<AdminJibbitzForm />} />
              <Route path="jibbitz/editar/:id" element={<AdminJibbitzForm />} />
              <Route path="jibbitz/detalhe/:id" element={<AdminJibbitzDetalhe />} />
              <Route path="jibbitz/stock" element={<AdminJibbitzStock />} />
              <Route path="jibbitz/imagens" element={<AdminJibbitzImagens />} />
              <Route path="jibbitz/categorias" element={<AdminJibbitzCategorias />} />
              <Route path="jibbitz/promocoes" element={<AdminJibbitzPromocoes />} />
              <Route path="jibbitz/vendas" element={<AdminJibbitzVendas />} />
            </Route>

          </Routes>
        </main>
      </div>

      {showStoreNavigation && !hideFooter && <Footer />}
    </div>
  );
}

function App() {
  return (
    <Router>
      <SystemAlert />
      <FavoritesProvider>
        <MainApp />
      </FavoritesProvider>
    </Router>
  );
}

export default App;
