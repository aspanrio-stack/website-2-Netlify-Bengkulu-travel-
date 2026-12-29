export interface Order {
  id: string; name: string; phone: string; email?: string;
  route: string; date: string; departureTime?: string; passengers: number;
  pickup: string; dropoff?: string;
  harga: number; kodeUnik: number; total: number;
  status: 'pending' | 'success' | 'cancelled'; paymentMethod: 'qris' | 'tunai';
  createdAt: string; confirmedAt?: string;
}
export interface Ticket { token: string; verifyUrl: string; expiresAt: Date }
export type DocType = 'ticket' | 'invoice';
export const formatRp = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
