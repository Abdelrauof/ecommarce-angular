import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BrandSummary, CatalogProduct } from '../../core/models/catalog.model';
import { CatalogService } from '../../core/services/catalog.service';
import { extractApiError } from '../../core/utils/http-error.util';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { ProductTileComponent } from '../../shared/components/product-tile/product-tile.component';

@Component({
  selector: 'app-brand-details-page',
  standalone: true,
  imports: [FormsModule, RouterLink, ProductTileComponent, PaginationComponent],
  templateUrl: './brand-details-page.component.html',
  styleUrl: './brand-details-page.component.css',
})
export class BrandDetailsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly catalog = inject(CatalogService);

  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly brand = signal<BrandSummary | null>(null);
  readonly products = signal<CatalogProduct[]>([]);
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalResults = signal(0);

  sortBy = '-sold';
  private brandId = '';

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.brandId = params.get('id') ?? '';
      this.currentPage.set(1);
      if (this.brandId) {
        void this.loadBrandDetails();
      }
    });
  }

  async loadBrandDetails(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set('');
    try {
      const [brand, prodRes] = await Promise.all([
        this.catalog.fetchBrandById(this.brandId),
        this.catalog.fetchProducts({
          brandId: this.brandId,
          page: this.currentPage(),
          limit: 20,
          sort: this.sortBy || undefined,
        }),
      ]);
      this.brand.set(brand);
      this.products.set(prodRes.data);
      this.totalResults.set(prodRes.results ?? prodRes.data.length);
      this.totalPages.set(prodRes.metadata?.numberOfPages ?? 1);
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Could not load brand details.'));
    } finally {
      this.loading.set(false);
    }
  }

  onSortChange(): void {
    this.currentPage.set(1);
    void this.loadBrandDetails();
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    void this.loadBrandDetails();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
