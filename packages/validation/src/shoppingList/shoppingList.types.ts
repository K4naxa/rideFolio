export interface ShoppingItem {
  id: string;
  name: string;
  vehicleId: string;
  price: number | null;
  isPurchased: boolean;
  purchasedAt: Date | null;
  createdAt: Date;
}
