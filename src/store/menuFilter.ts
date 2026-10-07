let pendingCategory = 'all';

export function chooseMenuCategory(id: string) {
  pendingCategory = id;
}

export function takeMenuCategory() {
  const next = pendingCategory;
  pendingCategory = 'all';
  return next;
}
