import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_V1 } from '../config/api.config';
import { ItemEnvelope, ListEnvelope } from '../models/api.model';
import {
  BrandSummary,
  CatalogProduct,
  CategorySummary,
  ProductQueryOptions,
  SubcategorySummary,
} from '../models/catalog.model';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);

  async fetchProducts(options: ProductQueryOptions = {}): Promise<ListEnvelope<CatalogProduct>> {
    const keyword = options.keyword?.trim();
    if (keyword) {
      return this.searchProductsLocally(keyword, options);
    }

    let params = new HttpParams().set('limit', String(options.limit ?? 20));
    if (options.page) params = params.set('page', String(options.page));
    if (options.sort) params = params.set('sort', options.sort);
    if (options.categoryId) params = params.set('category[in]', options.categoryId);
    if (options.subcategoryId) params = params.set('subcategory[in]', options.subcategoryId);
    if (options.brandId) params = params.set('brand', options.brandId);
    if (options.minPrice !== undefined && options.minPrice > 0) {
      params = params.set('price[gte]', String(options.minPrice));
    }
    if (options.maxPrice !== undefined && options.maxPrice > 0) {
      params = params.set('price[lte]', String(options.maxPrice));
    }

    return firstValueFrom(
      this.http.get<ListEnvelope<CatalogProduct>>(`${API_V1}/products`, { params }),
    );
  }

  private async searchProductsLocally(
    keyword: string,
    options: ProductQueryOptions,
  ): Promise<ListEnvelope<CatalogProduct>> {
    const page1 = await firstValueFrom(
      this.http.get<ListEnvelope<CatalogProduct>>(`${API_V1}/products`, {
        params: new HttpParams().set('limit', '50').set('page', '1'),
      }),
    );

    const totalPages = page1.metadata?.numberOfPages ?? 1;
    let combined = [...page1.data];

    if (totalPages > 1) {
      const extraRequests = Array.from({ length: totalPages - 1 }, (_, i) =>
        firstValueFrom(
          this.http.get<ListEnvelope<CatalogProduct>>(`${API_V1}/products`, {
            params: new HttpParams().set('limit', '50').set('page', String(i + 2)),
          }),
        ),
      );
      const rest = await Promise.all(extraRequests);
      for (const batch of rest) {
        combined = combined.concat(batch.data);
      }
    }

    const q = keyword.toLowerCase();
    let filtered = combined.filter((item) => {
      const haystack = [
        item.title,
        item.description,
        item.category?.name,
        item.brand?.name,
        ...(item.subcategory?.map((s) => s.name) ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    if (options.categoryId) {
      filtered = filtered.filter((item) => item.category?._id === options.categoryId);
    }
    if (options.subcategoryId) {
      filtered = filtered.filter((item) =>
        item.subcategory?.some((sub) => sub._id === options.subcategoryId),
      );
    }
    if (options.brandId) {
      filtered = filtered.filter((item) => item.brand?._id === options.brandId);
    }
    if (options.minPrice !== undefined && options.minPrice > 0) {
      filtered = filtered.filter(
        (item) => (item.priceAfterDiscount ?? item.price) >= options.minPrice!,
      );
    }
    if (options.maxPrice !== undefined && options.maxPrice > 0) {
      filtered = filtered.filter(
        (item) => (item.priceAfterDiscount ?? item.price) <= options.maxPrice!,
      );
    }

    if (options.sort === 'price') {
      filtered.sort(
        (a, b) => (a.priceAfterDiscount ?? a.price) - (b.priceAfterDiscount ?? b.price),
      );
    } else if (options.sort === '-price') {
      filtered.sort(
        (a, b) => (b.priceAfterDiscount ?? b.price) - (a.priceAfterDiscount ?? a.price),
      );
    } else if (options.sort === '-ratingsAverage') {
      filtered.sort((a, b) => (b.ratingsAverage ?? 0) - (a.ratingsAverage ?? 0));
    } else if (options.sort === '-sold') {
      filtered.sort((a, b) => (b.sold ?? 0) - (a.sold ?? 0));
    }

    const limit = options.limit ?? 20;
    const page = Math.max(1, options.page ?? 1);
    const totalPagesOut = Math.max(1, Math.ceil(filtered.length / limit));
    const safePage = Math.min(page, totalPagesOut);
    const start = (safePage - 1) * limit;

    return {
      results: filtered.length,
      metadata: {
        currentPage: safePage,
        numberOfPages: totalPagesOut,
        limit,
        nextPage: safePage < totalPagesOut ? safePage + 1 : undefined,
        prevPage: safePage > 1 ? safePage - 1 : undefined,
      },
      data: filtered.slice(start, start + limit),
    };
  }

  async fetchProductById(id: string): Promise<CatalogProduct> {
    const res = await firstValueFrom(
      this.http.get<ItemEnvelope<CatalogProduct>>(`${API_V1}/products/${encodeURIComponent(id)}`),
    );
    return res.data;
  }

  async fetchCategories(limit = 50): Promise<ListEnvelope<CategorySummary>> {
    const params = new HttpParams().set('limit', String(limit));
    return firstValueFrom(
      this.http.get<ListEnvelope<CategorySummary>>(`${API_V1}/categories`, { params }),
    );
  }

  async fetchCategoryById(id: string): Promise<CategorySummary> {
    const res = await firstValueFrom(
      this.http.get<ItemEnvelope<CategorySummary>>(
        `${API_V1}/categories/${encodeURIComponent(id)}`,
      ),
    );
    return res.data;
  }

  async fetchCategorySubcategories(categoryId: string): Promise<SubcategorySummary[]> {
    const res = await firstValueFrom(
      this.http.get<ListEnvelope<SubcategorySummary>>(
        `${API_V1}/categories/${encodeURIComponent(categoryId)}/subcategories`,
      ),
    );
    return res.data;
  }

  async fetchSubcategories(limit = 100): Promise<ListEnvelope<SubcategorySummary>> {
    const params = new HttpParams().set('limit', String(limit));
    return firstValueFrom(
      this.http.get<ListEnvelope<SubcategorySummary>>(`${API_V1}/subcategories`, { params }),
    );
  }

  async fetchSubcategoryById(id: string): Promise<SubcategorySummary> {
    const res = await firstValueFrom(
      this.http.get<ItemEnvelope<SubcategorySummary>>(
        `${API_V1}/subcategories/${encodeURIComponent(id)}`,
      ),
    );
    return res.data;
  }

  async fetchBrands(page = 1, limit = 40): Promise<ListEnvelope<BrandSummary>> {
    const params = new HttpParams().set('page', String(page)).set('limit', String(limit));
    return firstValueFrom(
      this.http.get<ListEnvelope<BrandSummary>>(`${API_V1}/brands`, { params }),
    );
  }

  async fetchAllBrands(): Promise<BrandSummary[]> {
    const first = await this.fetchBrands(1, 40);
    const totalPages = first.metadata?.numberOfPages ?? 1;
    if (totalPages <= 1) return first.data;

    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) => this.fetchBrands(i + 2, 40)),
    );
    return first.data.concat(...rest.map((page) => page.data));
  }

  async fetchBrandById(id: string): Promise<BrandSummary> {
    const res = await firstValueFrom(
      this.http.get<ItemEnvelope<BrandSummary>>(`${API_V1}/brands/${encodeURIComponent(id)}`),
    );
    return res.data;
  }
}
