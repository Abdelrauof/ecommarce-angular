export interface SavedAddress {
  _id: string;
  name: string;
  details: string;
  phone: string;
  city: string;
}

export interface CreateAddressPayload {
  name: string;
  details: string;
  phone: string;
  city: string;
}
