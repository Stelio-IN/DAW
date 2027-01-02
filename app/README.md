# React + Vite

A Home apresenta a secção Instagram e categorias após o último carrossel de
Jibbitz. Os atalhos Comprar abrem `/loja` e `/jibbitz`; Ver lojas abre
`/lojas`. O link Seguir abre o Instagram numa nova aba.
Os três cartões ficam lado a lado no desktop e empilhados no mobile.
A página `/lojas` apresenta Amilcar Cabral (Loja no. 664), Baia Mall e
Novarre Matola Mall, com contactos telefónicos clicáveis e pesquisa no Google
Maps numa nova aba. Os cartões seguem o design público e adaptam-se ao mobile.

O carrossel de Jibbitz da Home apresenta cartões de 280 px, imagens sem
corte e navegação por setas ou rolagem horizontal, com adaptação ao telemóvel.
Os dois carrosséis de produtos seguem o mesmo formato responsivo, com cores
e ações organizadas sem sobreposição.

## Responsividade da loja

Os catálogos de produtos e Jibbitz usam uma grelha fluida, cartões com altura
automática e ações sem deslocamentos fixos. Pesquisa e ordenação mantêm-se
visíveis sem sobrepor os produtos. Até 840 px, os filtros abrem num painel
lateral com rolagem própria.
O menu de navegação móvel fecha automaticamente ao selecionar uma página,
incluindo links de categorias que alteram apenas os filtros da mesma loja.
Abrir um submenu não fecha o painel.
Os cartões da Home e das lojas de produtos e Jibbitz abrem os detalhes ao
clicar na imagem, texto ou espaço livre, com navegação por teclado também.
O coração continua a alternar o favorito sem abrir os detalhes. As camadas
dos cartões ficam abaixo da navegação, mesmo com o menu lateral aberto.
As chamadas de novidades da Home usam texto ilustrativo e levam à Loja.
Até 1100 px, o nome e o logout ficam dentro do menu lateral. Os
atalhos de favoritos, carrinho e compras têm áreas de toque de 44 px e
contadores posicionados sobre o respetivo ícone.
Ao mudar de página, a área pública abre no topo, incluindo a navegação pelo
histórico do navegador. A rolagem de carrosséis e filtros na mesma página
não é reiniciada; links com âncora mantêm o comportamento existente.
Os detalhes mostram sugestões em carrossel abaixo do artigo: produtos sugerem
outros produtos e Jibbitz sugerem outros Jibbitz, excluindo o artigo atual.
Usam os catálogos existentes, com setas, rolagem horizontal e cartões clicáveis.
Quando não existem alternativas ou a consulta falha, é apresentada uma mensagem.
O rodapé não é apresentado no carrinho nem no pagamento; mantém-se nas outras
páginas públicas.

Os ajustes públicos estão em `src/assets/style/storefront-responsive.css`,
limitados a `.storefront`: larguras da página e navegação, conteúdo da Home,
newsletter do rodapé e detalhes do produto adaptam-se ao espaço disponível.
A rolagem horizontal dos carrosséis e das miniaturas é preservada; o painel
administrativo e a lógica do backend não são alterados.

## Visual do painel administrativo

O painel utiliza uma paleta verde Crocs, cartões, tabelas e formulários
consistentes. Os estilos partilhados estão em
`src/assets/style/admin-theme.css`, limitados a `.admin-layout` para não
alterar a loja. A barra lateral branca pode ser recolhida e destaca a página
ativa em verde.

Até 900 px, o menu administrativo abre por um botão no topo, sem reduzir a
largura das telas. Fecha ao escolher uma página, clicar fora ou premir Escape.
O menu tem rolagem própria e mantém a opção de recolher no desktop.
Cada mudança de rota administrativa reinicia a rolagem do conteúdo no topo.
Formulários e painéis adaptam-se à largura disponível, enquanto tabelas largas
mantêm a rolagem horizontal dentro dos seus próprios blocos.
Os estilos de clientes e associações promocionais aplicam-se independentemente
da preferência de movimento reduzido. A impressão de pedidos continua sem menu.

A secção Produtos partilha cabeçalhos e etapas visuais para selecionar artigos,
associar cores, adicionar variações e organizar imagens. Na listagem, o artigo
selecionado fica destacado e pode ser escolhido também com o teclado.
As imagens dos cartões de Todos os produtos ajustam-se à largura disponível
numa área proporcional, mantendo a imagem completa, sem cortes ou distorção.
Nas associações, a seleção usa listas de cartões em vez de tabelas; as cores
associadas e o stock aparecem em blocos compactos. A seleção e a associação
ficam num único painel, com divisórias internas em vez de cartões separados.
Em ecrãs pequenos, as secções são empilhadas dentro do mesmo painel.
A associação de imagens indica o passo atual (produto, cor e galeria), mostra
a quantidade de imagens por cor e orienta explicitamente a escolha da cor.
Ao selecionar produto ou cor, o foco e a área visível acompanham o próximo
passo; cores sem imagens apresentam instruções para adicionar a primeira.
As listas de associação de tamanhos e imagens mostram a imagem principal
disponível entre as cores do produto, ou a primeira imagem quando não há
uma principal. Produtos sem imagens mantêm o ícone de produto.
A seleção nas três associações permite pesquisar por nome ou ID (sem
distinguir maiúsculas ou acentos), filtrar por estado e ordenar por nome ou ID.
São apresentados 10 produtos por página, com contagem dos resultados.
Os filtros não alteram o produto já selecionado. A pesquisa e a paginação
operam no navegador sobre os dados das APIs existentes.
As telas de cadastro e catálogo utilizam cabeçalhos com atalhos, cartões de
produto e um resumo lateral. O cadastro organiza os campos por identificação,
organização e disponibilidade, com pré-visualização e criação de categoria
recolhível. No catálogo, a pesquisa por nome e os filtros de categoria
atualizam a lista sem alterar o produto selecionado.
A tela Todos os pedidos permite combinar pesquisa (cliente, produto ou ID),
estado de pagamento, intervalo de datas inclusivo e intervalo do total em MZN.
Inclui ordenação e paginação de 20 itens. Os dados continuam a vir da API
existente; cada linha representa um item, e o total é o do pedido. O resumo
conta cada pedido apenas uma vez, mesmo quando contém vários itens.
O detalhe do pedido apresenta os artigos, o total original e os dados do
cliente em áreas organizadas, com consulta por ID e impressão sem o menu.
O estoque geral reúne as tabelas num painel pesquisável, com indicadores de
variações críticas. As promoções usam um painel único com seleção de campanha,
formulário e associações separados por divisórias internas.
O estoque de cada produto também utiliza um painel único: resumo no topo,
seletor pesquisável de cores e uma tabela dinâmica dos tamanhos da cor
selecionada. As alterações por guardar são mantidas ao alternar entre cores;
a atualização continua a usar a API existente, somando a quantidade indicada
ao estoque e permitindo definir ou remover o preço específico.

## Exclusão de produtos

A [migração de exclusão em cascata](../../../BackEndSemestral/migrations/20261231_product_delete_cascade.sql)
deve ser executada manualmente na base pretendida, com backup e as escritas da
aplicação suspensas. Não é aplicada automaticamente. Converte as tabelas
envolvidas para InnoDB e substitui chaves estrangeiras duplicadas.
Se existirem referências órfãs, a verificação inicial interrompe a migração:
corrija esses registos antes de repetir, sem desativar as chaves estrangeiras.
As alterações DDL fazem commit implícito; em caso de falha posterior, reveja o
erro e o estado da base antes de repetir ou restaurar o backup.

Excluir um produto diretamente em `products` remove as suas cores associadas, variações,
estoque, imagens, tamanhos associados, associações promocionais, avaliações,
favoritos e histórico de preços. Cores e tamanhos partilhados, campanhas e
pedidos e pagamentos não são apagados. Itens vendidos, compras e vendas
promocionais relacionados também são eliminados. Os totais dos pedidos não
são recalculados e nenhum pagamento é reembolsado; os relatórios perdem esses
artigos. Se já aplicou a versão anterior com RESTRICT, execute novamente o
ficheiro completo atualizado para substituir essas regras por CASCADE.
A exclusão dos registos de imagens não elimina ficheiros externos no Cloudinary.

## Segurança e acompanhamento administrativo

As operações administrativas exigem uma sessão com perfil `admin` validado
no servidor. Reinicie o backend e volte a iniciar sessão após atualizar a
aplicação. Clientes podem ser pesquisados por nome ou email; o histórico
mostra apenas os pedidos associados ao seu utilizador na base de dados.
Pedidos antigos associados incorretamente não são reatribuídos automaticamente.

Os pedidos usam a identidade da sessão no servidor, não um ID enviado pelo
cliente; a atualização administrativa não permite alterar o utilizador do
pedido. O registo legado de pagamento também exige sessão; a sua tabela
atual não associa pagamentos a utilizadores nem confirma o pagamento junto do
PayPal. Os endpoints antigos `/create-order` e `/capture-order` são restritos
a administradores. O upload administrativo aceita JPEG, PNG, WebP ou GIF,
até 5 MB, e verifica a assinatura do ficheiro antes de o enviar.

O acompanhamento de entrega é independente do pagamento: pendente, em
preparação, enviado, entregue ou cancelado. Cancelar a entrega não reembolsa
o pagamento nem devolve produtos ao estoque. Pedidos antigos ficam como
«Não registado» até um administrador iniciar o acompanhamento.

**A migração não foi aplicada automaticamente.** Para ativar o acompanhamento,
faça primeiro uma cópia de segurança, confirme a base de dados de destino e
revise e execute manualmente [a migração SQL](../../../BackEndSemestral/migrations/20261223_order_fulfillment.sql)
no MySQL, por exemplo através do phpMyAdmin. Sem a migração, os detalhes dos
pedidos continuam acessíveis, mas o acompanhamento apresentará um erro.

## Aplicação instalável (PWA)

Execute `npm install` e `npm run build`, depois use `npm run preview` para
testar a versão de produção. No navegador, use a opção de instalar a aplicação.
Em produção é necessário HTTPS; `localhost` também permite o teste.

Após a primeira visita, a interface e alguns recursos ficam disponíveis
offline. Produtos, dados da conta, funcionalidades administrativas
e pagamentos dependem da internet e dos respetivos serviços. O service worker
não guarda respostas da API nem dados pessoais no cache.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh
