const axios = require('axios');
const ExcelJS = require('exceljs');
const { XMLParser } = require('fast-xml-parser');

async function fetchJson(url) {
  const res = await axios.get(url, { timeout: 20000, responseType: 'text' });
  const text = res.data;

  // detect XML (RSS/Atom) vs JSON
  const isXml = typeof text === 'string' && text.trim().startsWith('<?xml');
  if (!isXml) {
    try {
      return JSON.parse(text);
    } catch (e) {
      // return raw text if not JSON
      return text;
    }
  }

  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '', allowBooleanAttributes: true, parseTagValue: false });
  const parsed = parser.parse(text);
  return parsed;
}

function pickProductFields(item) {
  // Handle XML-parsed g: namespaced tags like g:id, g:price, etc.
  const get = (keys) => {
    for (const k of keys) {
      if (item[k] != null) return item[k];
    }
    return '';
  };

  // g:price may include currency like "2500.00 EGP" -> split
  let priceRaw = get(['g:price', 'price', 'g_price', 'g:price:'] ) || '';
  let price = priceRaw;
  let currency = '';
  if (typeof priceRaw === 'string' && priceRaw.trim()) {
    const parts = priceRaw.trim().split(/\s+/);
    if (parts.length >= 2 && !isNaN(parts[0].replace(/,/g, ''))) {
      price = parts[0];
      currency = parts.slice(1).join(' ');
    }
  }

  const image = get(['g:image_link', 'g:additional_image_link', 'image', 'g:image', 'g:images']);

  return {
    id: get(['g:id', 'id', 'guid']) || '',
    title: get(['title', 'name']) || '',
    description: get(['description']) || '',
    price: price || '',
    currency: currency || get(['currency', 'g:price_currency']) || '',
    brand: get(['g:brand', 'brand']) || '',
    categories: Array.isArray(item.category) ? item.category.join(' | ') : (get(['category', 'g:product_type']) || ''),
    stock: get(['g:availability', 'availability']) || '',
    link: get(['link', 'url']) || '',
    image: Array.isArray(image) ? image[0] : image || ''
  };
}

async function exportFeed(url, outFile) {
  const json = await fetchJson(url);
  // Determine where the products array might be located (handle RSS/Atom XML)
  function findProductsArray(obj, depth = 0, maxDepth = 6) {
    if (Array.isArray(obj) && obj.length > 0 && typeof obj[0] === 'object') return obj;
    if (depth >= maxDepth || obj == null || typeof obj !== 'object') return null;

    // common keys to check first
    const common = ['products', 'data', 'items', 'item', 'entries', 'entries.item'];
    for (const k of common) {
      if (obj[k] && Array.isArray(obj[k])) return obj[k];
    }

    for (const v of Object.values(obj)) {
      if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'object') return v;
    }

    for (const v of Object.values(obj)) {
      if (v && typeof v === 'object') {
        const found = findProductsArray(v, depth + 1, maxDepth);
        if (found) return found;
      }
    }
    return null;
  }

  const products = findProductsArray(json);
  if (!products || products.length === 0) {
    throw new Error('No products array found in feed JSON');
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Products');

  const columns = [
    { header: 'ID', key: 'id', width: 24 },
    { header: 'Title', key: 'title', width: 40 },
    { header: 'Description', key: 'description', width: 60 },
    { header: 'Price', key: 'price', width: 12 },
    { header: 'Currency', key: 'currency', width: 10 },
    { header: 'Brand', key: 'brand', width: 20 },
    { header: 'Categories', key: 'categories', width: 30 },
    { header: 'Stock', key: 'stock', width: 10 },
    { header: 'Link', key: 'link', width: 60 },
    { header: 'Image', key: 'image', width: 60 }
  ];

  sheet.columns = columns;

  for (const p of products) {
    const row = pickProductFields(p);
    sheet.addRow(row);
  }

  await workbook.xlsx.writeFile(outFile);
}

module.exports = { exportFeed };
