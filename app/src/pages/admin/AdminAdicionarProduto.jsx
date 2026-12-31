import { notify } from '../../services/alerts';
import { useState, useEffect } from 'react';
import { adminFetch as fetch } from '../../services/adminFetch';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Package, Plus } from 'lucide-react';
import '../../assets/style/AdminAdicionarProduto.css';

const AdminAdicionarProduto = () => {
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',                 // ✅ CORRETO
    category_id: '',
    category_name: '',
    gender_id: '',
    status: 'ativo',
  });

  const [novaCategoria, setNovaCategoria] = useState('');
  const [descricaoCategoria, setDescricaoCategoria] = useState('');
  const [categorias, setCategorias] = useState([]);

  /* ===================== SUBMIT PRODUTO ===================== */
  const handleSubmit = async () => {
    console.log('📤 SUBMIT CLICKADO');
    console.log('📦 FORM STATE:', form);

    const payload = {
      name: form.name,
      description: form.description,
      price: Number(form.price),               // ✅ price
      category_id: Number(form.category_id),
      gender_id: Number(form.gender_id),
      status: form.status,
    };

    console.log('📨 PAYLOAD ENVIADO:', payload);
    console.log('🔍 TYPES:', {
      price: typeof payload.price,
      category_id: typeof payload.category_id,
      gender_id: typeof payload.gender_id,
    });

    try {
      const response = await fetch('http://localhost:3005/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      console.log('📥 RESPONSE STATUS:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ RESPONSE ERROR BODY:', errorText);
        throw new Error('Erro ao criar produto');
      }

      const data = await response.json();
      console.log('✅ RESPONSE DATA:', data);

      notify(`Produto criado com sucesso! ID: ${data.product_id}`, "success");

      setForm({
        name: '',
        description: '',
        price: '',
        category_id: '',
        category_name: '',
        gender_id: '',
        status: 'ativo',
      });
    } catch (error) {
      console.error('🔥 CATCH ERROR:', error);
      notify('Erro ao criar produto', "error");
    }
  };

  /* ===================== CATEGORIAS ===================== */
  useEffect(() => {
    const fetchCategorias = async () => {
      console.log('📡 Buscando categorias...');
      try {
        const res = await fetch('http://localhost:3005/api/categories');
        console.log('📥 STATUS CATEGORIAS:', res.status);

        const data = await res.json();
        console.log('📦 CATEGORIAS RECEBIDAS:', data);

        setCategorias(data);
      } catch (err) {
        console.error('❌ Erro ao buscar categorias:', err);
      }
    };
    fetchCategorias();
  }, []);

  const adicionarCategoria = async () => {
    console.log('➕ ADICIONAR CATEGORIA CLICKADO');
    console.log('📄 NOVA CATEGORIA:', {
      name: novaCategoria,
      description: descricaoCategoria,
    });

    const nome = novaCategoria.trim();
    const descricao = descricaoCategoria.trim();

    if (!nome) {
      notify('Digite o nome da categoria.');
      return;
    }

    const jaExiste = categorias.some(
      (cat) => cat.name.toLowerCase() === nome.toLowerCase()
    );
    console.log('🔎 Categoria já existe?', jaExiste);

    if (jaExiste) {
      notify('Essa categoria já existe.', "error");
      return;
    }

    try {
      const response = await fetch('http://localhost:3005/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: nome,
          description: descricao,
        }),
      });

      console.log('📥 RESPONSE STATUS CATEGORIA:', response.status);

      if (!response.ok) throw new Error();

      const novaCategoriaCriada = await response.json();
      console.log('✅ CATEGORIA CRIADA:', novaCategoriaCriada);

      setCategorias((prev) => [...prev, novaCategoriaCriada]);
      setNovaCategoria('');
      setDescricaoCategoria('');
      notify('Categoria adicionada com sucesso!', "success");
    } catch (error) {
      console.error('🔥 ERRO AO ADICIONAR CATEGORIA:', error);
      notify('Erro ao adicionar categoria.', "error");
    }
  };

  /* ===================== RENDER ===================== */
  return (
    <div className="admin-product-workspace product-editor-page">
      <header className="product-page-heading product-heading-with-action">
        <div>
        <p>CATÁLOGO / PRODUTOS</p>
        <h1>Adicionar produto</h1>
        <span>Preencha os dados do artigo. Depois associe as cores, tamanhos e imagens.</span>
        </div>
        <Link className="product-secondary-link" to="/admin/produtos"><ArrowLeft size={17} /> Voltar ao catálogo</Link>
      </header>
    <div className="product-editor-layout">
      <div className="form-section product-editor-form">
        <h2>Informações do Produto</h2>
        <p className="product-panel-note">Dados principais para apresentar o produto na loja.</p>

        <section className="product-editor-section">
        <h3><span className="product-step">1</span> Identificação</h3>
        <div className="product-editor-field">
        <label htmlFor="new-product-name">Produto</label>
        <input
          id="new-product-name"
          placeholder="Ex.: Classic Clog"
          value={form.name}
          onChange={(e) =>
            setForm({ ...form, name: e.target.value })
          }
        />
        </div>
        <div className="product-editor-field">
        <label htmlFor="new-product-description">Descrição</label>
        <textarea
          id="new-product-description"
          rows={4}
          placeholder="Descreva as características do produto..."
          value={form.description}
          onChange={(e) =>
            setForm({ ...form, description: e.target.value })
          }
        />
        </div>
        </section>

        <section className="product-editor-section">
        <h3><span className="product-step">2</span> Organização</h3>
        <div className="product-editor-fields">
        <div className="product-editor-field">
        <label htmlFor="new-product-category">Categoria</label>
        <select
          id="new-product-category"
          value={form.category_id}
          onChange={(e) => {
            console.log('📂 CATEGORIA SELECIONADA:', e.target.value);
            const selected = categorias.find(
              (c) => c.category_id === Number(e.target.value)
            );
            console.log('📂 CATEGORIA OBJ:', selected);

            setForm({
              ...form,
              category_id: e.target.value,
              category_name: selected?.name || '',
            });
          }}
        >
          <option value="">Selecione</option>
          {categorias.map((cat) => (
            <option key={cat.category_id} value={cat.category_id}>
              {cat.name}
            </option>
          ))}
        </select>
        </div>
        <div className="product-editor-field">
        <label htmlFor="selected-product-category">Categoria Selecionada</label>
        <input id="selected-product-category" value={form.category_name} readOnly />
        </div>
        </div>

        <details className="categoria-inserir product-category-disclosure">
          <summary><Plus size={16} /> Adicionar nova categoria</summary>
          <div className="categoria-form">
            <input
              value={novaCategoria}
              onChange={(e) => setNovaCategoria(e.target.value)}
              placeholder="Nome da categoria"
              aria-label="Nome da nova categoria"
            />
            <input
              value={descricaoCategoria}
              onChange={(e) =>
                setDescricaoCategoria(e.target.value)
              }
              placeholder="Descrição da categoria"
              aria-label="Descrição da nova categoria"
            />
            <button type="button" onClick={adicionarCategoria}>
              Adicionar
            </button>
          </div>
        </details>
        </section>

        <section className="product-editor-section">
        <h3><span className="product-step">3</span> Preço e disponibilidade</h3>
        <div className="product-editor-fields">
        <div className="product-editor-field">
        <label htmlFor="new-product-price">Preço</label>
        <input
          id="new-product-price"
          type="number"
          placeholder="Preço em MZN"
          value={form.price}
          onChange={(e) => {
            console.log('💰 PREÇO DIGITADO:', e.target.value);
            setForm({ ...form, price: e.target.value });
          }}
        />
        </div>
        <div className="product-editor-field">
        <label htmlFor="new-product-gender">Gênero</label>
        <select
          id="new-product-gender"
          value={form.gender_id}
          onChange={(e) =>
            setForm({ ...form, gender_id: e.target.value })
          }
        >
          <option value="">Selecione</option>
          <option value="1">Masculino</option>
          <option value="2">Feminino</option>
          <option value="3">Unissex</option>
        </select>
        </div>
        <div className="product-editor-field">
        <label htmlFor="new-product-status">Status</label>
        <select
          id="new-product-status"
          value={form.status}
          onChange={(e) =>
            setForm({ ...form, status: e.target.value })
          }
        >
          <option value="ativo">Ativo</option>
          <option value="inativo">Inativo</option>
        </select>
        </div>
        </div>
        </section>
        <div className="product-editor-actions">
        <span>As cores, os tamanhos e as imagens são associados após o cadastro.</span>
        <button className="publish-btn" onClick={handleSubmit}>
          <Check size={18} /> Cadastrar novo produto
        </button>
        </div>
      </div>
      <aside className="product-editor-preview">
        <p className="product-preview-label">PRÉ-VISUALIZAÇÃO</p>
        <div className="product-preview-image"><Package size={56} /></div>
        <span className={`status-badge ${form.status}`}>{form.status === 'ativo' ? 'Ativo' : 'Inativo'}</span>
        <h2>{form.name || 'Nome do produto'}</h2>
        <p className="product-preview-category">{form.category_name || 'Selecione uma categoria'}</p>
        <p className="catalog-detail-price">{form.price || '0,00'} MZN</p>
        <p className="product-preview-description">{form.description || 'A descrição do artigo aparecerá aqui.'}</p>
        <div className="product-preview-next">
          <h3>Próximos passos</h3>
          <ol><li>Cadastrar o produto</li><li>Associar cores e tamanhos</li><li>Adicionar imagens à galeria</li></ol>
        </div>
      </aside>
      </div>
    </div>
  );
};

export default AdminAdicionarProduto;
