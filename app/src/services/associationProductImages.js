export function getAssociationProductImages(products) {
  const images = new Map();
  const primaryIds = new Set();

  for (const product of products) {
    const available = (product.Images || []).filter(image => image.image_url);
    const primary = available.find(image =>
      image.is_primary === true || Number(image.is_primary) === 1
    );
    const image = primary || available[0];
    if (image && (!images.has(product.product_id) ||
      (primary && !primaryIds.has(product.product_id)))) {
      images.set(product.product_id, image.image_url);
      if (primary) primaryIds.add(product.product_id);
    }
  }

  return images;
}
