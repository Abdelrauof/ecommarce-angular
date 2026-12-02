import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BrandSummary, CatalogProduct, CategorySummary } from '../../core/models/catalog.model';
import { CatalogService } from '../../core/services/catalog.service';
import { extractApiError } from '../../core/utils/http-error.util';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { ProductTileComponent } from '../../shared/components/product-tile/product-tile.component';

@Component({
  selector: 'app-products-page',
  standalone: true,
  imports: [FormsModule, RouterLink, ProductTileComponent, PaginationComponent],
  templateUrl: './products-page.component.html',
  styleUrl: './products-page.component.css',
})
export class ProductsPageComponent implements OnInit {
  private readonly catalog = inject(CatalogService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly products = signal<CatalogProduct[]>([]);
  readonly categories = signal<CategorySummary[]>([]);
  readonly brands = signal<BrandSummary[]>([]);
  readonly totalResults = signal(0);
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);

  keyword = '';
  selectedCategory = '';
  selectedBrand = '';
  selectedSort = '-sold';
  minPrice: number | null = null;
  maxPrice: number | null = null;

  ngOnInit(): void {
    void this.loadFilterOptions();
    this.route.queryParamMap.subscribe((query) => {
      this.keyword = query.get('keyword') ?? '';
      this.selectedCategory = query.get('category') ?? '';
      this.selectedBrand = query.get('brand') ?? '';
      this.selectedSort = query.get('sort') ?? '-sold';
      const minP = query.get('minPrice');
      const maxP = query.get('maxPrice');
      this.minPrice = minP ? Number(minP) : null;
      this.maxPrice = maxP ? Number(maxP) : null;
      const pageNum = Number(query.get('page') ?? '1');
      this.currentPage.set(Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1);
      void this.loadProducts();
    });
  }

  private async loadFilterOptions(): Promise<void> {
    try {
      const [catsRes, allBrands] = await Promise.all([
        this.catalog.fetchCategories(40),
        this.catalog.fetchAllBrands(),
      ]);
      this.categories.set(catsRes.data);
      this.brands.set(allBrands);
    } catch {
      // Non-blocking: filter dropdowns stay optional if catalog metadata fails.
    }
  }

  async loadProducts(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set('');
    try {
      const res = await this.catalog.fetchProducts({
        page: this.currentPage(),
        limit: 20,
        sort: this.selectedSort || undefined,
        keyword: this.keyword || undefined,
        categoryId: this.selectedCategory || undefined,
        brandId: this.selectedBrand || undefined,
        minPrice: this.minPrice ?? undefined,
        maxPrice: this.maxPrice ?? undefined,
      });
      this.products.set(res.data);
      this.totalResults.set(res.results ?? res.data.length);
      this.currentPage.set(res.metadata?.currentPage ?? 1);
      this.totalPages.set(res.metadata?.numberOfPages ?? 1);
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Could not load products.'));
    } finally {
      this.loading.set(false);
    }
  }

  applyFilters(resetPage = true): void {
    const queryParams: Record<string, string | number | null> = {
      keyword: this.keyword.trim() || null,
      category: this.selectedCategory || null,
      brand: this.selectedBrand || null,
      sort: this.selectedSort || null,
      minPrice: this.minPrice && this.minPrice > 0 ? this.minPrice : null,
      maxPrice: this.maxPrice && this.maxPrice > 0 ? this.maxPrice : null,
      page: resetPage ? 1 : this.currentPage(),
    };
    void this.router.navigate(['/products'], { queryParams });
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    this.applyFilters(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  clearFilters(): void {
    this.keyword = '';
    this.selectedCategory = '';
    this.selectedBrand = '';
    this.selectedSort = '-sold';
    this.minPrice = null;
    this.maxPrice = null;
    this.applyFilters(true);
  }
}
