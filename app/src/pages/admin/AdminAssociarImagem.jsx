import { confirmAction, notify } from '../../services/alerts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { adminFetch as fetch } from '../../services/adminFetch';
import { Star, Pencil, Trash2, Check, ArrowRight, Image as ImageIcon } from 'lucide-react';
import AssociationProductPicker from '../../component/AssociationProductPicker';
import { getAssociationProductImages } from '../../services/associationProductImages';
import '../../assets/style/AdminProductImages.css';

const API = 'http://localhost:3005/api';

const AdminProductImages = () => {
  const [data, setData] = useState([]);
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  const [coresProduto, setCoresProduto] = useState([]);
  const [corSelecionada, setCorSelecionada] = useState(null);
  const colorHeadingRef = useRef(null);
  const galleryHeadingRef = useRef(null);

  const [imageUrl, setImageUrl] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);

  const [editImageId, setEditImageId] = useState(null);
  const [editImageUrl, setEditImageUrl] = useState('');

  /* ================= FETCH ================= */
  useEffect(() => {
    fetch(`${API}/product-colors/prod-info`)
      .then(res => {
        if (!res.ok) throw new Error('Não foi possível carregar os produtos e as imagens.');
        return res.json();
      })
      .then(setData)
      .catch(console.error);
  }, []);

  /* ================= PRODUTO ================= */
  const handleProdutoClick = (produto) => {
    setProdutoSelecionado(produto);
    setCoresProduto(data.filter(p => p.product_id === produto.product_id));
    setCorSelecionada(null);
    colorHeadingRef.current?.focus({ preventScroll: true });
    colorHeadingRef.current?.scrollIntoView({ block: 'nearest' });
  };

  /* ================= COR ================= */
  const handleCorClick = (cor) => {
    setCorSelecionada(cor);
    galleryHeadingRef.current?.focus({ preventScroll: true });
    galleryHeadingRef.current?.scrollIntoView({ block: 'nearest' });
  };

  /* ================= ADD ================= */
  const handleSalvarImagem = async () => {
    if (!imageUrl) return notify('Informe a URL da imagem');

    const res = await fetch(`${API}/product-images`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        product_color_id: corSelecionada.product_color_id,
        image_url: imageUrl,
        is_primary: isPrimary ? 1 : 0,
      }),
    });

    const novaImagem = await res.json();

    setCorSelecionada({
      ...corSelecionada,
      Images: [...corSelecionada.Images, novaImagem],
    });

    setImageUrl('');
    setIsPrimary(false);
  };

  /* ================= DELETE ================= */
  const handleDeleteImage = async (imageId) => {
    if (!await confirmAction('Eliminar esta imagem?')) return;

    await fetch(`${API}/product-images/${imageId}`, {
      method: 'DELETE',
    });

    setCorSelecionada({
      ...corSelecionada,
      Images: corSelecionada.Images.filter(i => i.image_id !== imageId),
    });
  };

  /* ================= SET PRIMARY ================= */
  const handleSetPrimary = async (imageId) => {
    await fetch(`${API}/product-images/set-primary/${imageId}`, {
      method: 'PUT',
    });

    setCorSelecionada({
      ...corSelecionada,
      Images: corSelecionada.Images.map(img => ({
        ...img,
        is_primary: img.image_id === imageId,
      })),
    });
  };

  /* ================= UPDATE ================= */
  const handleUpdateImage = async (imageId) => {
    const res = await fetch(`${API}/product-images/${imageId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image_url: editImageUrl }),
    });

    const updated = await res.json();

    setCorSelecionada({
      ...corSelecionada,
      Images: corSelecionada.Images.map(img =>
        img.image_id === imageId ? updated : img
      ),
    });

    setEditImageId(null);
    setEditImageUrl('');
  };

  const pickerProducts = useMemo(() => {
    const images = getAssociationProductImages(data);
    return [...new Map(data.map(p => [p.product_id, p])).values()].map(p => ({
      id: p.product_id, name: p.product_name, status: p.status,
      image: images.get(p.product_id), source: p,
    }));
  }, [data]);
  const currentStep = !produtoSelecionado ? 1 : !corSelecionada ? 2 : 3;

  /* ================= RENDER ================= */
  return (
  <div className="admin-images-container admin-product-workspace">
    <header className="product-page-heading">
      <p>CATÁLOGO / PRODUTOS</p>
      <h1>Associar imagens</h1>
      <span>Escolha o produto e a cor para organizar a galeria do artigo.</span>
    </header>

    <div className="association-panel">
      <ol className="image-association-flow" aria-label="Etapas para associar imagens">
        {[
          ['Produto', produtoSelecionado?.product_name || 'Escolha um produto'],
          ['Cor', corSelecionada?.Color.name || 'Depois, escolha uma cor'],
          ['Imagens', corSelecionada ? `${corSelecionada.Images.length} imagens nesta cor` : 'Veja ou adicione imagens'],
        ].map(([title, description], index) => (
          <li key={title} aria-current={currentStep === index + 1 ? 'step' : undefined} data-complete={currentStep > index + 1}>
            <span className="image-flow-number">{currentStep > index + 1 ? <Check size={16} /> : index + 1}</span>
            <span><strong>{title}</strong><small>{description}</small></span>
          </li>
        ))}
      </ol>
      {/* PRODUTOS */}
      <div className="card association-section association-picker">
        <h3><span className="product-step">1</span> Produto</h3>
        <p className="product-panel-note">Selecione o artigo que pretende editar.</p>
        <AssociationProductPicker
          products={pickerProducts}
          selectedId={produtoSelecionado?.product_id}
          onSelect={handleProdutoClick}
        />
      </div>

      <div className="association-section">
      {/* CORES */}
      <div className="association-subsection">
        <h3 ref={colorHeadingRef} tabIndex={-1} className="image-stage-heading"><span className="product-step">2</span> Escolha a cor</h3>
        <p className="image-association-guidance" role="status">
          {!produtoSelecionado ? 'Primeiro selecione um produto na lista.' :
            corSelecionada ? `Cor ${corSelecionada.Color.name} selecionada. A galeria desta cor está abaixo.` :
              `Produto: ${produtoSelecionado.product_name}. Agora clique numa cor abaixo para ver ou adicionar as suas imagens.`}
        </p>
        {!produtoSelecionado ? (
          <p className="hint">Selecione um produto</p>
        ) : coresProduto.length === 0 ? (
          <p className="hint">Este produto não possui cores associadas. Associe uma cor ao produto para poder adicionar imagens.</p>
        ) : (
          <div className="cores-list scrollable">
            {coresProduto.map(c => {
              const selected = corSelecionada?.product_color_id === c.product_color_id;
              const imageCount = (selected ? corSelecionada.Images : c.Images).length;
              return (
              <button
                type="button"
                key={c.product_color_id}
                className={`cor-item ${corSelecionada?.product_color_id === c.product_color_id ? 'active' : ''}`}
                onClick={() => handleCorClick(c)}
                aria-label={`Ver imagens da cor ${c.Color.name}`}
                aria-pressed={selected}
              >
                <span className="color-dot" style={{ backgroundColor: c.Color.hex_code }} />
                <span className="cor-info">
                  <strong>{c.Color.name}</strong>
                  <small>{imageCount} {imageCount === 1 ? 'imagem' : 'imagens'} · Stock: {c.stock_quantity_total}</small>
                  <small className="image-color-action">{selected ? 'Galeria aberta' : 'Ver imagens'} <ArrowRight size={14} /></small>
                </span>
                {selected && <Check className="association-check" size={18} />}
              </button>
              );
            })}
          </div>
        )}
      </div>

      {/* IMAGENS */}
      <div className="association-subsection">
        <h3 id="image-association-gallery-heading" ref={galleryHeadingRef} tabIndex={-1} className="image-stage-heading"><span className="product-step">3</span> {corSelecionada ? `Imagens de ${corSelecionada.Color.name}` : 'Imagens da cor'}</h3>
        <p className="product-panel-note">{corSelecionada ? `${produtoSelecionado.product_name} · ${corSelecionada.Images.length} imagens nesta cor` : 'Cada cor tem a sua própria galeria de imagens.'}</p>

        {!corSelecionada ? (
          <div className="hint image-association-empty">
            <ImageIcon size={30} aria-hidden="true" />
            <strong>Escolha uma cor para ver as imagens</strong>
            <span>{produtoSelecionado ? 'Clique em “Ver imagens” numa das cores acima. A galeria e o formulário aparecem aqui.' : 'Primeiro selecione um produto e depois escolha uma das suas cores.'}</span>
          </div>
        ) : (
          <>
            {/* ADD */}
            <div className="form-group-row">
              <input
                type="text"
                value={imageUrl}
                onChange={e => setImageUrl(e.target.value)}
                placeholder="URL da imagem"
                aria-label="URL da imagem"
              />
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={isPrimary}
                  onChange={e => setIsPrimary(e.target.checked)}
                />
                Primária
              </label>
              <button className="btn-primary" onClick={handleSalvarImagem}>
                Adicionar
              </button>
            </div>

            {/* GALERIA */}
            {corSelecionada.Images.length === 0 && <p className="hint" role="status">Esta cor ainda não possui imagens. Introduza uma URL no campo acima para adicionar a primeira.</p>}
            <div className="gallery" role="region" aria-labelledby="image-association-gallery-heading">
              {corSelecionada.Images.map(img => (
                <div key={img.image_id} className="img-card">
                  <img src={img.image_url} alt={`${produtoSelecionado.product_name} — ${corSelecionada.Color.name}`} />
                  {img.is_primary && <span className="badge-primary">Primária</span>}

                  <div className="img-actions">
                    <button
                      className="btn-icon"
                      onClick={() => handleSetPrimary(img.image_id)}
                      title="Definir como principal"
                      aria-label="Definir como principal"
                    >
                      <Star size={16} />
                    </button>
                    <button
                      className="btn-icon"
                      onClick={() => {
                        setEditImageId(img.image_id);
                        setEditImageUrl(img.image_url);
                      }}
                      title="Editar URL"
                      aria-label="Editar URL"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="btn-icon"
                      onClick={() => handleDeleteImage(img.image_id)}
                      title="Eliminar"
                      aria-label="Eliminar imagem"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {editImageId === img.image_id && (
                    <div className="edit-box">
                      <input
                        type="text"
                        value={editImageUrl}
                        onChange={e => setEditImageUrl(e.target.value)}
                        placeholder="Nova URL"
                        aria-label="Nova URL da imagem"
                      />
                      <button className="btn-small" onClick={() => handleUpdateImage(img.image_id)}>
                        Salvar
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      </div>
    </div>
  </div>
);
};

export default AdminProductImages;
