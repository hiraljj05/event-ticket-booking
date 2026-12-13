export interface User {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
}
export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string; 
  price: number;
  seatsAvailable: number;
}
export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

/** A booking as listed on My Bookings: includes the event summary and whether it can still be cancelled. */
export interface BookingWithEvent extends Booking {
  canCancel: boolean;
  event: Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'category' | 'dateTime'>;
}