# React + Vite

## Visual do painel administrativo

O painel utiliza uma paleta verde Crocs, cartões, tabelas e formulários
consistentes. Os estilos partilhados estão em
`src/assets/style/admin-theme.css`, limitados a `.admin-layout` para não
alterar a loja. O menu permite recolher a barra lateral e destaca a página
ativa.

A secção Produtos partilha cabeçalhos e etapas visuais para selecionar artigos,
associar cores, adicionar variações e organizar imagens. Na listagem, o artigo
selecionado fica destacado e pode ser escolhido também com o teclado.
Nas associações, a seleção usa listas de cartões em vez de tabelas; as cores
associadas e o stock aparecem em blocos compactos. A seleção e a associação
ficam num único painel, com divisórias internas em vez de cartões separados.
Em ecrãs pequenos, as secções são empilhadas dentro do mesmo painel.
A associação de imagens indica o passo atual (produto, cor e galeria), mostra
a quantidade de imagens por cor e orienta explicitamente a escolha da cor.
Ao selecionar produto ou cor, o foco e a área visível acompanham o próximo
passo; cores sem imagens apresentam instruções para adicionar a primeira.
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
