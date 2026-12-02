export interface CategorySummary {
  _id: string;
  name: string;
  slug?: string;
  image?: string;
}

export interface SubcategorySummary {
  _id: string;
  name: string;
  slug?: string;
  category: string | CategorySummary;
}

export interface BrandSummary {
  _id: string;
  name: string;
  slug?: string;
  image?: string;
}

export interface CatalogProduct {
  _id: string;
  id?: string;
  title: string;
  slug?: string;
  description?: string;
  price: number;
  priceAfterDiscount?: number;
  quantity?: number;
  sold?: number;
  imageCover: string;
  images?: string[];
  category?: CategorySummary;
  subcategory?: SubcategorySummary[];
  brand?: BrandSummary;
  ratingsAverage?: number;
  ratingsQuantity?: number;
}

export interface ProductQueryOptions {
  page?: number;
  limit?: number;
  sort?: string;
  keyword?: string;
  categoryId?: string;
  subcategoryId?: string;
  brandId?: string;
  minPrice?: number;
  maxPrice?: number;
}
