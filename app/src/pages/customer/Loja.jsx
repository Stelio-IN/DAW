import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import PropTypes from "prop-types";
import CatalogueCards from "./CatalogueCards";
import { useCatalogue, itemName, itemPrice } from "./useCatalogue";

const genders = { 2: "Homem", 3: "Mulher", 4: "Unissex" };
const selected = (params, key) => (params.get(key) || "").split(",").filter(id => /^\d+$/.test(id));

export default function Loja({ accessories = false }) {
  const [params, setParams] = useSearchParams();
  const [expanded, setExpanded] = useState(false);
  const category = accessories ? "jibbitzCategory" : "category";
  const categories = useCatalogue(accessories ? "jibbitz/categories" : "categories");
  const gender = useCatalogue(accessories ? null : "gender");
  const color = useCatalogue(accessories ? null : "colors");
  const size = useCatalogue(accessories ? null : "sizes");
  const groups = [
    ...(!accessories ? [["gender","Género",gender]] : []),
    [category,"Categoria",categories],
    ...(!accessories ? [["color","Cor",color],["size","Tamanho",size]] : []),
  ];
  const query = new URLSearchParams();
  const search = params.get("search") || "";
  const sort = params.get("sort") || "default";
  const active = [];
  const filters = groups.map(([key,title,source]) => {
    const ids = selected(params,key);
    if (ids.length) query.set(key, ids.join(","));
    const options = source.items.map(entry => ({
      id: String(entry[(key === category ? "category" : key) + "_id"]),
      label: entry.name ?? entry.size,
      hex: entry.hex_code,
    }));
    for (const id of ids) {
      const label = options.find(o => o.id === id)?.label ?? (key === "gender" && genders[id] || title + " " + id);
      active.push({ key, label, id });
    }
    return { key, title, source, ids, options };
  });
  if (search) query.set("search", search);
  const source = useCatalogue(accessories ? "jibbitz/jibs/" : "products/pr/filters?" + query);
  const chosen = selected(params,category);
  const min = params.get("minPrice");
  const max = params.get("maxPrice");
  const items = source.items.filter(item => {
    if (accessories && chosen.length && !chosen.includes(String(item.category_id))) return false;
    if (accessories && !itemName(item).toLowerCase().includes(search.toLowerCase())) return false;
    return (!min || itemPrice(item) >= Number(min)) && (!max || itemPrice(item) <= Number(max));
  });
  if (sort === "asc" || sort === "desc") items.sort((a,b) => (itemPrice(a)-itemPrice(b)) * (sort === "asc" ? 1 : -1));
  if (sort === "az" || sort === "za") items.sort((a,b) => itemName(a).localeCompare(itemName(b),"pt") * (sort === "az" ? 1 : -1));

  function update(values) {
    const next = new URLSearchParams(params);
    for (const [key,value] of Object.entries(values)) {
      if (value) next.set(key,value);
      else next.delete(key);
    }
    setParams(next);
  }
  function toggle(key,id) {
    const ids = selected(params,key);
    update({ [key]: (ids.includes(id) ? ids.filter(v => v !== id) : [...ids,id]).join(",") });
  }
  const count = active.length + Number(Boolean(search)) + Number(Boolean(min || max));
  return <div className="cx-page market market-catalogue">
    <div className="market-wrap">
      <h1 className="sr-only">{accessories ? "Jibbitz" : "Loja"}</h1>
      <div className="market-bar">
        <button className="market-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <SlidersHorizontal /> Filtros {count || ""}
        </button>
        <form role="search" key={search} onSubmit={e => {
          e.preventDefault();
          update({ search: e.currentTarget.elements.term.value.trim() });
        }}>
          <input name="term" type="search" defaultValue={search} placeholder="Pesquisar artigos…" aria-label="Pesquisar artigos" />
          <button aria-label="Pesquisar"><Search /></button>
        </form>
        <select aria-label="Ordenar por" value={sort} onChange={e => update({sort:e.target.value === "default" ? "" : e.target.value})}>
          <option value="default">Ordenar por</option>
          <option value="az">Nome A–Z</option><option value="za">Nome Z–A</option>
          <option value="asc">Preço crescente</option><option value="desc">Preço decrescente</option>
        </select>
      </div>
      {count > 0 && <div className="market-chips">
        {active.map(({key,id,label}) => <button key={key+id} onClick={() => toggle(key,id)}>{label}<X /></button>)}
        {search && <button onClick={() => update({search:""})}>{search}<X /></button>}
        {(min || max) && <button onClick={() => update({minPrice:"",maxPrice:""})}>{min || "0"} – {max || "∞"} MZN<X /></button>}
        <button className="cx-text" onClick={() => setParams(sort === "default" ? {} : { sort })}>Limpar filtros</button>
      </div>}
      <div className="market-layout">
        <aside className={expanded ? "market-filters expanded" : "market-filters"}>
          <h2><SlidersHorizontal /> Filtros</h2>
          {filters.map(({key,title,source: list,options,ids},index) =>
            <details key={key} open={index === 0 || ids.length > 0}>
              <summary>{title}<ChevronDown /></summary>
              {list.error && <button onClick={list.retry}>Tentar novamente</button>}
              {list.loading && <p>A carregar…</p>}
              <div className="market-options">
                {options.map(option => <label key={option.id}>
                  <input type="checkbox" checked={ids.includes(option.id)} onChange={() => toggle(key,option.id)} />
                  {option.hex && <i style={{backgroundColor:option.hex}} />}{option.label}
                </label>)}
              </div>
            </details>)}
          <details open={Boolean(min || max)}>
            <summary>Preço em MZN <ChevronDown /></summary>
            <form key={min + ":" + max} onSubmit={e => {
              e.preventDefault();
              const {low,high} = e.currentTarget.elements;
              if (low.value && high.value && Number(low.value) > Number(high.value)) {
                high.setCustomValidity("O máximo deve ser igual ou superior ao mínimo.");
                high.reportValidity();
                return;
              }
              update({minPrice:low.value,maxPrice:high.value});
            }} onInput={e => e.currentTarget.elements.high.setCustomValidity("")}>
              <input name="low" type="number" min="0" step="0.01" placeholder="Mínimo" aria-label="Preço mínimo" defaultValue={min || ""} />
              <input name="high" type="number" min="0" step="0.01" placeholder="Máximo" aria-label="Preço máximo" defaultValue={max || ""} />
              <button className="cx-primary">Aplicar preço</button>
            </form>
          </details>
          <button className="market-toggle" onClick={() => setExpanded(false)}>Ver resultados</button>
        </aside>
        <CatalogueCards source={source} items={items} />
      </div>
    </div>
  </div>;
}
Loja.propTypes = { accessories: PropTypes.bool };
