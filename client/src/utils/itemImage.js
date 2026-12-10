const API_URL = import.meta.env.VITE_API_URL || '';

const asset = (name) => `/images/items/${name}.webp`;

const titleImages = [
  [['denim jacket', 'jacket'], 'red-jacket'],
  [['backpack', 'rucksack'], 'black-backpack'],
  [['iphone', 'smartphone', 'mobile phone', 'cell phone'], 'iphone-13-pro'],
  [['water bottle', 'flask', 'thermos'], 'blue-water-bottle'],
  [['canvas shoes', 'sneaker', 'trainers', 'shoes'], 'white-canvas-shoes'],
  [['wedding ring', 'gold ring', 'ring', 'jewelry', 'jewellery'], 'gold-ring'],
  [['keyring', 'keys', 'key set'], 'keys'],
  [['notebook', 'journal', 'textbook', 'book', 'stationery'], 'notebook'],
  [['wallet', 'card holder', 'id card', 'student card', 'document'], 'wallet']
];

const categoryImages = {
  Electronics: 'iphone-13-pro',
  Bags: 'black-backpack',
  Bag: 'black-backpack',
  Keys: 'keys',
  Clothing: 'red-jacket',
  'Books & Stationery': 'notebook',
  Jewellery: 'gold-ring',
  Jewelry: 'gold-ring',
  'ID & Cards': 'wallet',
  Accessories: 'blue-water-bottle',
  Shoes: 'white-canvas-shoes',
  Sports: 'white-canvas-shoes',
  Other: 'wallet'
};

export function getPhotoUrl(gridFsId) {
  return `${API_URL}/api/public/items/photo/${gridFsId}`;
}

export function getItemFallbackImage(item = {}) {
  const haystack = `${item.title || ''} ${item.description || ''}`.toLowerCase();
  const exact = titleImages.find(([terms]) => terms.some((term) => haystack.includes(term)));
  if (exact) return asset(exact[1]);
  if ((item.category === 'Bags' || item.category === 'Bag') && /blue|navy|teal/i.test(item.color || '')) return asset('blue-backpack');
  return asset(categoryImages[item.category] || 'wallet');
}
