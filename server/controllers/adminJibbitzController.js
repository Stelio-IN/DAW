import { QueryTypes, literal, Op } from 'sequelize';
import db from '../models/index.js';
import { matchesImageType, uploadToCloudinary } from './imageUploadController.js';

const {
  Jibbitz, JibbitzCategory, JibbitzStock, JibbitzImage, JibbitzGroup, JibbitzGroupItem,
  JibbitzPromotion, JibbitzPromotionItem, JibbitzPromotionSale, JibbitzOrderItem,
} = db;

const JIBBITZ_STATUS = ['ativo', 'esgotado', 'descontinuado'];
const CATEGORY_STATUS = ['ativo', 'inativo'];
const PROMOTION_STATUS = ['ativo', 'inativo', 'expirado'];
const GROUP_TYPES = ['letters', 'numbers', 'icons', 'custom'];

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const handle = action => async (req, res) => {
  try {
    await action(req, res);
  } catch (error) {
    if (error instanceof RequestError) return res.status(error.status).json({ message: error.message });
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ message: 'Já existe um registo com estes dados.' });
    }
    console.error('Erro na gestão de jibbitz:', error);
    return res.status(500).json({ message: 'Não foi possível concluir a operação.' });
  }
};

/* ================= VALIDAÇÃO ================= */
const fail = (message, status = 400) => { throw new RequestError(status, message); };

const parseId = (value, label = 'Identificador') => {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) fail(`${label} inválido.`);
  return id;
};

const parseText = (value, label, max, required = true) => {
  const text = typeof value === 'string' ? value.trim() : '';
  if (required && !text) fail(`Preencha o campo ${label}.`);
  if (text.length > max) fail(`O campo ${label} aceita no máximo ${max} caracteres.`);
  return text || null;
};

const isBlank = value => value === undefined || value === null || value === '';

const parseMoney = (value, label, { min = 0 } = {}) => {
  const amount = Number(value);
  if (isBlank(value) || !Number.isFinite(amount) || amount < min || amount > 99999999.99) {
    fail(`Indique um valor válido em ${label}.`);
  }
  return Math.round(amount * 100) / 100;
};

const parseInteger = (value, label, min = 0) => {
  const number = Number(value);
  if (isBlank(value) || !Number.isInteger(number) || number < min || number > 2147483647) {
    fail(`Indique um número inteiro válido em ${label}.`);
  }
  return number;
};

const parseOption = (value, options, label) => {
  if (!options.includes(value)) fail(`${label} inválido.`);
  return value;
};

const parseImageUrl = value => {
  const url = parseText(value, 'URL da imagem', 255);
  let parsed = null;
  try { parsed = new URL(url); } catch { /* tratado abaixo */ }
  if (!['http:', 'https:'].includes(parsed?.protocol)) fail('Indique uma URL de imagem válida (http ou https).');
  return url;
};

const findOrFail = async (model, id, message) => await model.findByPk(id) || fail(message, 404);
const findJibbitz = value => findOrFail(Jibbitz, parseId(value, 'Jibbitz'), 'Jibbitz não encontrado.');

const ensureSkuAvailable = async (sku, jibbitzId = null) => {
  if (!sku) return;
  const used = await JibbitzStock.findOne({
    where: { sku, ...(jibbitzId ? { jibbitz_id: { [Op.ne]: jibbitzId } } : {}) },
  });
  if (used) fail('Este SKU já pertence a outro jibbitz.', 409);
};

const select = (sql, replacements = {}) => db.sequelize.query(sql, { replacements, type: QueryTypes.SELECT });

/* ================= JIBBITZ ================= */
// O stock não tem chave única por jibbitz: usa-se sempre o registo mais antigo.
const catalogueQuery = where => `
  SELECT j.jibbitz_id, j.name, j.description, j.price, j.status, j.category_id, j.created_at, j.updated_at,
    c.name AS category_name, c.status AS category_status,
    COALESCE(js.stock_quantity, 0) AS stock_quantity, js.sku, COALESCE(js.cost_price, 0) AS cost_price,
    (SELECT i.image_url FROM jibbitz_images i WHERE i.jibbitz_id = j.jibbitz_id
      ORDER BY i.is_primary DESC, i.image_id LIMIT 1) AS primary_image_url,
    (SELECT COUNT(*) FROM jibbitz_images i WHERE i.jibbitz_id = j.jibbitz_id) AS image_count,
    (SELECT COALESCE(SUM(s.quantity), 0) FROM jibbitz_order_items s
      JOIN orders o ON o.order_id = s.order_id WHERE s.jibbitz_id = j.jibbitz_id) AS units_sold
  FROM jibbitz j
  LEFT JOIN jibbitz_categories c ON c.category_id = j.category_id
  LEFT JOIN jibbitz_stock js ON js.stock_id =
    (SELECT MIN(s.stock_id) FROM jibbitz_stock s WHERE s.jibbitz_id = j.jibbitz_id)
  ${where}
  ORDER BY j.jibbitz_id DESC`;

const toCatalogueItem = row => ({
  ...row,
  image_count: Number(row.image_count),
  units_sold: Number(row.units_sold),
});

const salesQuery = where => `
  SELECT s.id, s.order_id, s.jibbitz_id, s.quantity,
    CASE WHEN s.is_on_promotion = 1 THEN s.promo_unit_price ELSE s.base_price END AS unit_price,
    CASE WHEN s.is_on_promotion = 1 THEN s.total_promo_price ELSE s.total_base_price END AS total,
    CASE WHEN s.is_on_promotion = 1 THEN s.profit_with_promo ELSE s.profit_without_promo END AS profit,
    COALESCE(s.total_cost, 0) AS total_cost, COALESCE(s.is_on_promotion, 0) AS is_on_promotion,
    s.discount_percentage, p.name AS promotion_name,
    j.name AS jibbitz_name,
    (SELECT i.image_url FROM jibbitz_images i WHERE i.jibbitz_id = s.jibbitz_id
      ORDER BY i.is_primary DESC, i.image_id LIMIT 1) AS primary_image_url,
    o.order_date, o.customer_name, o.phone, o.payment_method, o.payment_status,
    COALESCE(f.fulfillment_status, 'NOT_RECORDED') AS fulfillment_status
  FROM jibbitz_order_items s
  JOIN orders o ON o.order_id = s.order_id
  LEFT JOIN jibbitz j ON j.jibbitz_id = s.jibbitz_id
  LEFT JOIN jibbitz_promotions p ON p.promotion_id = s.promotion_id
  LEFT JOIN order_fulfillment f ON f.order_id = s.order_id
  ${where}
  ORDER BY o.order_date DESC, s.id DESC`;

const parseJibbitz = async body => {
  const values = {
    name: parseText(body?.name, 'nome', 255),
    description: parseText(body?.description, 'descrição', 5000, false),
    category_id: parseId(body?.category_id, 'Categoria'),
    price: parseMoney(body?.price, 'preço', { min: 0.01 }),
    status: parseOption(body?.status ?? 'ativo', JIBBITZ_STATUS, 'Estado'),
  };
  await findOrFail(JibbitzCategory, values.category_id, 'Categoria não encontrada.');
  return values;
};

const list = handle(async (req, res) => {
  res.json((await select(catalogueQuery(''))).map(toCatalogueItem));
});

const detail = handle(async (req, res) => {
  const id = parseId(req.params.id, 'Jibbitz');
  const [row] = await select(catalogueQuery('WHERE j.jibbitz_id = :id'), { id });
  if (!row) fail('Jibbitz não encontrado.', 404);
  const [images, groups, promotions, sales] = await Promise.all([
    JibbitzImage.findAll({ where: { jibbitz_id: id }, order: [['is_primary', 'DESC'], ['image_id', 'ASC']] }),
    select(`SELECT g.group_id, g.name, gi.variant_label FROM jibbitz_group_items gi
      JOIN jibbitz_groups g ON g.group_id = gi.group_id WHERE gi.jibbitz_id = :id ORDER BY g.name`, { id }),
    select(`SELECT p.promotion_id, p.name, p.discount_percentage, p.start_date, p.end_date, p.status
      FROM jibbitz_promotions p WHERE p.promotion_id IN (
        SELECT pi.promotion_id FROM jibbitz_promotion_items pi
        LEFT JOIN jibbitz_group_items gi ON gi.group_id = pi.group_id
        WHERE pi.jibbitz_id = :id OR gi.jibbitz_id = :id
      ) ORDER BY p.end_date DESC`, { id }),
    select(salesQuery('WHERE s.jibbitz_id = :id'), { id }),
  ]);
  res.json({ ...toCatalogueItem(row), images, groups, promotions, sales });
});

const create = handle(async (req, res) => {
  const values = await parseJibbitz(req.body);
  const stock = {
    stock_quantity: parseInteger(isBlank(req.body.stock_quantity) ? 0 : req.body.stock_quantity, 'stock inicial'),
    cost_price: parseMoney(isBlank(req.body.cost_price) ? 0 : req.body.cost_price, 'custo'),
    sku: parseText(req.body.sku, 'SKU', 100, false),
  };
  const imageUrl = isBlank(req.body.image_url) ? null : parseImageUrl(req.body.image_url);
  await ensureSkuAvailable(stock.sku);

  const jibbitz = await db.sequelize.transaction(async transaction => {
    const created = await Jibbitz.create(values, { transaction });
    const { jibbitz_id } = created;
    await JibbitzStock.create({ ...stock, jibbitz_id }, { transaction });
    if (imageUrl) await JibbitzImage.create({ jibbitz_id, image_url: imageUrl, is_primary: true }, { transaction });
    return created;
  });
  res.status(201).json(jibbitz);
});

const update = handle(async (req, res) => {
  const jibbitz = await findJibbitz(req.params.id);
  await jibbitz.update(await parseJibbitz(req.body));
  res.json(jibbitz);
});

const remove = handle(async (req, res) => {
  const { jibbitz_id } = await findJibbitz(req.params.id);
  const where = { jibbitz_id };
  if (await JibbitzOrderItem.count({ where }) || await JibbitzPromotionSale.count({ where })) {
    fail('Este jibbitz já foi vendido e não pode ser eliminado sem perder o histórico. Altere o estado para "descontinuado".', 409);
  }
  await db.sequelize.transaction(async transaction => {
    for (const model of [JibbitzPromotionItem, JibbitzGroupItem, JibbitzImage, JibbitzStock, Jibbitz]) {
      await model.destroy({ where, transaction });
    }
  });
  res.status(204).end();
});

/* ================= STOCK ================= */
const updateStock = handle(async (req, res) => {
  const { jibbitz_id } = await findJibbitz(req.params.id);
  const body = req.body || {};
  const adjust = isBlank(body.adjust) ? 0 : parseInteger(body.adjust, 'movimento de stock', -2147483647);
  const values = {};
  if (Object.hasOwn(body, 'cost_price')) values.cost_price = parseMoney(body.cost_price, 'custo');
  if (Object.hasOwn(body, 'sku')) {
    values.sku = parseText(body.sku, 'SKU', 100, false);
    await ensureSkuAvailable(values.sku, jibbitz_id);
  }
  if (!adjust && Object.keys(values).length === 0) fail('Não há alterações para guardar.');

  const find = () => JibbitzStock.findOne({ where: { jibbitz_id }, order: [['stock_id', 'ASC']] });
  const stock = await find();
  if (!stock) {
    if (adjust < 0) fail('O stock não pode ficar negativo.', 409);
    return res.status(201).json(await JibbitzStock.create({ jibbitz_id, stock_quantity: adjust, ...values }));
  }
  // Soma relativa na própria base de dados, para não anular uma venda feita em simultâneo.
  if (adjust) values.stock_quantity = literal(`stock_quantity + (${adjust})`);
  const [updated] = await JibbitzStock.update(values, {
    where: { stock_id: stock.stock_id, ...(adjust < 0 ? { stock_quantity: { [Op.gte]: -adjust } } : {}) },
  });
  if (!updated && adjust) fail('Não há stock suficiente para retirar essa quantidade.', 409);
  return res.json(await find());
});

/* ================= IMAGENS ================= */
const setPrimary = (jibbitzId, imageId) => JibbitzImage.update(
  { is_primary: literal(`image_id = ${Number(imageId)}`) },
  { where: { jibbitz_id: jibbitzId } }
);

const storeImage = async (jibbitzId, imageUrl, primary) => {
  const hasPrimary = await JibbitzImage.count({ where: { jibbitz_id: jibbitzId, is_primary: true } });
  const image = await JibbitzImage.create({ jibbitz_id: jibbitzId, image_url: imageUrl, is_primary: false });
  if (primary || !hasPrimary) {
    await setPrimary(jibbitzId, image.image_id);
    await image.reload();
  }
  return image;
};

const addImage = handle(async (req, res) => {
  const { jibbitz_id } = await findJibbitz(req.params.id);
  res.status(201).json(await storeImage(jibbitz_id, parseImageUrl(req.body?.image_url), Boolean(req.body?.is_primary)));
});

const uploadImage = handle(async (req, res) => {
  const { jibbitz_id } = await findJibbitz(req.params.id);
  if (!req.file || !matchesImageType(req.file)) fail('Envie uma imagem válida correspondente ao formato indicado.');
  const uploaded = await uploadToCloudinary(req.file, `jibbitz/${jibbitz_id}`);
  res.status(201).json(await storeImage(jibbitz_id, uploaded.secure_url, req.body?.is_primary === 'true'));
});

const findImage = value => findOrFail(JibbitzImage, parseId(value, 'Imagem'), 'Imagem não encontrada.');

const updateImage = handle(async (req, res) => {
  const image = await findImage(req.params.imageId);
  res.json(await image.update({ image_url: parseImageUrl(req.body?.image_url) }));
});

const makePrimary = handle(async (req, res) => {
  const image = await findImage(req.params.imageId);
  await setPrimary(image.jibbitz_id, image.image_id);
  res.json(await image.reload());
});

const removeImage = handle(async (req, res) => {
  const image = await findImage(req.params.imageId);
  await image.destroy();
  if (image.is_primary) {
    const next = await JibbitzImage.findOne({ where: { jibbitz_id: image.jibbitz_id }, order: [['image_id', 'ASC']] });
    if (next) await setPrimary(next.jibbitz_id, next.image_id);
  }
  res.status(204).end();
});

/* ================= CATEGORIAS ================= */
const parseCategory = async (body, id = null) => {
  const values = {
    name: parseText(body?.name, 'nome', 150),
    description: parseText(body?.description, 'descrição', 2000, false),
    status: parseOption(body?.status ?? 'ativo', CATEGORY_STATUS, 'Estado'),
  };
  const repeated = await JibbitzCategory.findOne({
    where: { name: values.name, ...(id ? { category_id: { [Op.ne]: id } } : {}) },
  });
  if (repeated) fail('Já existe uma categoria com este nome.', 409);
  return values;
};

const findCategory = value => findOrFail(JibbitzCategory, parseId(value, 'Categoria'), 'Categoria não encontrada.');

const listCategories = handle(async (req, res) => {
  res.json(await select(`SELECT c.category_id, c.name, c.description, c.status,
    (SELECT COUNT(*) FROM jibbitz j WHERE j.category_id = c.category_id) AS jibbitz_count
    FROM jibbitz_categories c ORDER BY c.name`));
});

const createCategory = handle(async (req, res) => {
  res.status(201).json(await JibbitzCategory.create(await parseCategory(req.body)));
});

const updateCategory = handle(async (req, res) => {
  const category = await findCategory(req.params.id);
  res.json(await category.update(await parseCategory(req.body, category.category_id)));
});

const removeCategory = handle(async (req, res) => {
  const category = await findCategory(req.params.id);
  if (await Jibbitz.count({ where: { category_id: category.category_id } })) {
    fail('Esta categoria tem jibbitz associados. Mova-os para outra categoria antes de a eliminar.', 409);
  }
  await category.destroy();
  res.status(204).end();
});

/* ================= GRUPOS ================= */
const parseGroup = body => ({
  name: parseText(body?.name, 'nome', 150),
  description: parseText(body?.description, 'descrição', 2000, false),
  group_type: parseOption(body?.group_type ?? 'custom', GROUP_TYPES, 'Tipo de grupo'),
});

const findGroup = value => findOrFail(JibbitzGroup, parseId(value, 'Grupo'), 'Grupo não encontrado.');

const listGroups = handle(async (req, res) => {
  const [groups, items] = await Promise.all([
    select('SELECT group_id, name, description, group_type FROM jibbitz_groups ORDER BY name'),
    select(`SELECT gi.id, gi.group_id, gi.jibbitz_id, gi.variant_label, gi.sort_order, j.name AS jibbitz_name
      FROM jibbitz_group_items gi LEFT JOIN jibbitz j ON j.jibbitz_id = gi.jibbitz_id
      ORDER BY gi.sort_order, gi.id`),
  ]);
  res.json(groups.map(group => ({ ...group, items: items.filter(item => item.group_id === group.group_id) })));
});

const createGroup = handle(async (req, res) => {
  res.status(201).json(await JibbitzGroup.create(parseGroup(req.body)));
});

const updateGroup = handle(async (req, res) => {
  const group = await findGroup(req.params.id);
  res.json(await group.update(parseGroup(req.body)));
});

const removeGroup = handle(async (req, res) => {
  const group = await findGroup(req.params.id);
  const where = { group_id: group.group_id };
  await JibbitzPromotionItem.destroy({ where });
  await JibbitzGroupItem.destroy({ where });
  await group.destroy();
  res.status(204).end();
});

const addGroupItem = handle(async (req, res) => {
  const { group_id } = await findGroup(req.params.id);
  const { jibbitz_id } = await findJibbitz(req.body?.jibbitz_id);
  if (await JibbitzGroupItem.count({ where: { group_id, jibbitz_id } })) {
    fail('Este jibbitz já faz parte do grupo.', 409);
  }
  const last = await JibbitzGroupItem.max('sort_order', { where: { group_id } });
  res.status(201).json(await JibbitzGroupItem.create({
    group_id, jibbitz_id,
    variant_label: parseText(req.body.variant_label, 'etiqueta', 50, false) || '',
    sort_order: (Number(last) || 0) + 1,
  }));
});

const removeGroupItem = handle(async (req, res) => {
  const item = await findOrFail(JibbitzGroupItem, parseId(req.params.itemId, 'Associação'), 'Associação não encontrada.');
  await item.destroy();
  res.status(204).end();
});

/* ================= PROMOÇÕES ================= */
const parsePromotion = body => {
  const dates = [body?.start_date, body?.end_date].map(value => new Date(value || NaN));
  if (dates.some(date => Number.isNaN(date.getTime()))) fail('Indique datas de início e de fim válidas.');
  if (dates[1] <= dates[0]) fail('A data de fim deve ser posterior à data de início.');
  const discount = parseMoney(body.discount_percentage, 'desconto', { min: 0.01 });
  if (discount >= 100) fail('O desconto deve ser inferior a 100%.');
  return {
    name: parseText(body.name, 'nome', 255),
    description: parseText(body.description, 'descrição', 2000, false),
    discount_percentage: discount,
    start_date: dates[0],
    end_date: dates[1],
    promo_stock_limit: isBlank(body.promo_stock_limit) ? null : parseInteger(body.promo_stock_limit, 'limite de stock', 1),
    status: parseOption(body.status ?? 'ativo', PROMOTION_STATUS, 'Estado'),
  };
};

const findPromotion = value => findOrFail(JibbitzPromotion, parseId(value, 'Promoção'), 'Promoção não encontrada.');

const listPromotions = handle(async (req, res) => {
  const [promotions, items] = await Promise.all([
    JibbitzPromotion.findAll({ order: [['promotion_id', 'DESC']] }),
    select(`SELECT pi.id, pi.promotion_id, pi.jibbitz_id, pi.group_id, j.name AS jibbitz_name, g.name AS group_name
      FROM jibbitz_promotion_items pi
      LEFT JOIN jibbitz j ON j.jibbitz_id = pi.jibbitz_id
      LEFT JOIN jibbitz_groups g ON g.group_id = pi.group_id ORDER BY pi.id`),
  ]);
  res.json(promotions.map(promotion => ({
    ...promotion.toJSON(),
    items: items.filter(item => item.promotion_id === promotion.promotion_id),
  })));
});

const createPromotion = handle(async (req, res) => {
  res.status(201).json(await JibbitzPromotion.create(parsePromotion(req.body)));
});

const updatePromotion = handle(async (req, res) => {
  const promotion = await findPromotion(req.params.id);
  res.json(await promotion.update(parsePromotion(req.body)));
});

const removePromotion = handle(async (req, res) => {
  const promotion = await findPromotion(req.params.id);
  const where = { promotion_id: promotion.promotion_id };
  if (await JibbitzPromotionSale.count({ where }) || await JibbitzOrderItem.count({ where })) {
    fail('Esta promoção já tem vendas registadas. Altere o estado para "inativo" em vez de a eliminar.', 409);
  }
  await JibbitzPromotionItem.destroy({ where });
  await promotion.destroy();
  res.status(204).end();
});

const addPromotionItem = handle(async (req, res) => {
  const { promotion_id } = await findPromotion(req.params.id);
  const byGroup = !isBlank(req.body?.group_id);
  if (byGroup === !isBlank(req.body?.jibbitz_id)) fail('Escolha um jibbitz ou um grupo para associar.');
  const target = byGroup
    ? { group_id: (await findGroup(req.body.group_id)).group_id }
    : { jibbitz_id: (await findJibbitz(req.body.jibbitz_id)).jibbitz_id };
  if (await JibbitzPromotionItem.count({ where: { promotion_id, ...target } })) {
    fail('Esta associação já existe nesta promoção.', 409);
  }
  res.status(201).json(await JibbitzPromotionItem.create({ promotion_id, ...target }));
});

const removePromotionItem = handle(async (req, res) => {
  const item = await findOrFail(JibbitzPromotionItem, parseId(req.params.itemId, 'Associação'), 'Associação não encontrada.');
  await item.destroy();
  res.status(204).end();
});

/* ================= VENDAS ================= */
const listSales = handle(async (req, res) => {
  res.json(await select(salesQuery('')));
});

export default {
  list, detail, create, update, remove, updateStock,
  addImage, uploadImage, updateImage, makePrimary, removeImage,
  listCategories, createCategory, updateCategory, removeCategory,
  listGroups, createGroup, updateGroup, removeGroup, addGroupItem, removeGroupItem,
  listPromotions, createPromotion, updatePromotion, removePromotion, addPromotionItem, removePromotionItem,
  listSales,
};
