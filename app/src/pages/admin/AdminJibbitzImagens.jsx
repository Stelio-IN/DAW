import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { Image as ImageIcon } from "lucide-react";
import AssociationProductPicker from "../../component/AssociationProductPicker";
import JibbitzFeedback from "../../component/JibbitzFeedback";
import JibbitzGallery from "../../component/JibbitzGallery";
import { useJibbitzData } from "../../component/useJibbitzData";
import "../../assets/style/AdminJibbitz.css";

function Gallery({ item, onChange }) {
  const { data, error, reload } = useJibbitzData(`/${item.jibbitz_id}`);
  if (!data) return <JibbitzFeedback loading error={error} onRetry={reload} />;
  return <JibbitzGallery jibbitzId={item.jibbitz_id} name={item.name} images={data.images}
    onChange={() => { reload(); onChange(); }} />;
}
Gallery.propTypes = { item: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired };

export default function AdminJibbitzImagens() {
  const { data, error, reload } = useJibbitzData("");
  const [selected, setSelected] = useState(null);
  const products = useMemo(() => (data || []).map(item => ({
    id: item.jibbitz_id, name: item.name, status: item.status, image: item.primary_image_url || undefined,
    meta: item.image_count === 1 ? "1 imagem" : `${item.image_count} imagens`, source: item,
  })), [data]);

  return <div className="admin-images-container admin-product-workspace">
    <header className="product-page-heading">
      <p>CATÁLOGO / JIBBITZ</p><h1>Imagens de jibbitz</h1><span>Escolha um jibbitz para organizar a sua galeria.</span>
    </header>
    <JibbitzFeedback loading={!data} error={error} onRetry={reload} />
    {data && <div className="association-panel">
      <div className="card association-section association-picker">
        <h3><span className="product-step">1</span> Jibbitz</h3>
        <AssociationProductPicker noun="jibbitz" products={products} selectedId={selected?.jibbitz_id} onSelect={setSelected} />
      </div>
      <div className="association-section jibbitz-gallery-panel">
        <h3><span className="product-step">2</span> {selected ? `Imagens de ${selected.name}` : "Imagens"}</h3>
        {selected ? <Gallery key={selected.jibbitz_id} item={selected} onChange={reload} /> :
          <div className="hint image-association-empty"><ImageIcon size={30} aria-hidden="true" /><strong>Nenhum jibbitz selecionado</strong><span>Escolha um na lista para ver e adicionar imagens.</span></div>}
      </div>
    </div>}
  </div>;
}
