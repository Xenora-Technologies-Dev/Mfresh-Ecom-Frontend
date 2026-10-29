import { api, qs, type ListParams, type PaginatedResponse } from "./client";

export type OrderKind = "BUYER_ORDER" | "SELLER_LISTING";

export type OrderStatus =
  | "PLACED"
  | "NEW"
  | "CONTACTED"
  | "QUOTED"
  | "CLOSED"
  | "UNDER_VERIFICATION"
  | "VERIFIED"
  | "REJECTED"
  | "CANCELLED";

export interface OrderItem {
  id: string;
  productId?: string | null;
  productSlug?: string | null;
  productName: string;
  productImage?: string | null;
  quantity: number;
  moqUnit: string;
  price: number;
  currency: string;
}

export interface CreateBuyerOrderItemInput {
  /** Required: the server re-reads name, price, unit and MOQ from the catalogue. */
  productId: string;
  productSlug?: string;
  productName: string;
  productImage?: string;
  quantity: number;
  /** Ignored by the server (catalogue values are used). */
  moqUnit?: string;
  price?: number;
  currency?: string;
}

export interface CreateBuyerOrderInput {
  /** Client UUID so a retried submit cannot create a duplicate (journey F41). */
  idempotencyKey?: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  userCompany?: string;
  userCountry?: string;
  items: CreateBuyerOrderItemInput[];
}

export interface CreateSellerListingInput {
  userName: string;
  userEmail: string;
  userPhone?: string;
  userCompany?: string;
  userCountry?: string;
  productName: string;
  productDescription?: string;
  productOrigin?: string;
  productImage?: string;
  productMoq?: number;
  productMoqUnit?: string;
  productPrice?: number;
  productCurrency?: string;
}

/** Unified order/listing record — buyer orders and seller listings share one resource, distinguished by `kind`. */
export interface Order {
  id: string;
  orderNumber: string;
  kind: OrderKind;
  status: OrderStatus;
  clerkUserId: string;
  userName: string;
  userEmail: string;
  userPhone?: string | null;
  userCompany?: string | null;
  userCountry?: string | null;
  productName?: string | null;
  productDescription?: string | null;
  productOrigin?: string | null;
  productImage?: string | null;
  productMoq?: number | null;
  productMoqUnit?: string | null;
  productPrice?: number | null;
  productCurrency?: string | null;
  remarks?: string | null;
  adminNotes?: string | null;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderListParams extends ListParams {
  kind?: OrderKind;
  status?: OrderStatus;
}

export interface ReviewOrderInput {
  status: "VERIFIED" | "REJECTED";
  remarks?: string;
}

export function createBuyerOrder(data: CreateBuyerOrderInput) {
  return api<Order>("/orders/buyer", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function createSellerListing(data: CreateSellerListingInput) {
  return api<Order>("/orders/seller-listing", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function listOrders(params: OrderListParams = {}) {
  return api<PaginatedResponse<Order>>(`/orders${qs(params)}`);
}

export function getOrder(id: string) {
  return api<Order>(`/orders/${encodeURIComponent(id)}`);
}

export function reviewOrder(id: string, data: ReviewOrderInput) {
  return api<Order>(`/orders/${id}/review`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function updateEnquiryStatus(
  id: string,
  data: { status: "NEW" | "CONTACTED" | "QUOTED" | "CLOSED" | "CANCELLED"; adminNotes?: string },
) {
  return api<Order>(`/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}
