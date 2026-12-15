let selectedId = '';
let selectedName = '';

export function selectedRestaurant() {
  return { id: selectedId, name: selectedName };
}

export function chooseRestaurant(id: string, name: string) {
  selectedId = id;
  selectedName = name;
}
