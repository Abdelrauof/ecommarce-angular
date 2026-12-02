import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CatalogProduct, SubcategorySummary } from '../../core/models/catalog.model';
import { CatalogService } from '../../core/services/catalog.service';
import { extractApiError } from '../../core/utils/http-error.util';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { ProductTileComponent } from '../../shared/components/product-tile/product-tile.component';

@Component({
  selector: 'app-subcategory-details-page',
  standalone: true,
  imports: [FormsModule, RouterLink, ProductTileComponent, PaginationComponent],
  templateUrl: './subcategory-details-page.component.html',
  styleUrl: './subcategory-details-page.component.css',
})
export class SubcategoryDetailsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly catalog = inject(CatalogService);

  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly subcategory = signal<SubcategorySummary | null>(null);
  readonly products = signal<CatalogProduct[]>([]);
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalResults = signal(0);

  sortBy = '-sold';
  private subcategoryId = '';

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.subcategoryId = params.get('id') ?? '';
      this.currentPage.set(1);
      if (this.subcategoryId) {
        void this.loadSubcategory();
      }
    });
  }

  parentCategoryId(): string | null {
    const sub = this.subcategory();
    if (!sub) return null;
    return typeof sub.category === 'string' ? sub.category : sub.category._id;
  }

  async loadSubcategory(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set('');
    try {
      const [sub, prodRes] = await Promise.all([
        this.catalog.fetchSubcategoryById(this.subcategoryId),
        this.catalog.fetchProducts({
          subcategoryId: this.subcategoryId,
          page: this.currentPage(),
          limit: 20,
          sort: this.sortBy || undefined,
        }),
      ]);
      this.subcategory.set(sub);
      this.products.set(prodRes.data);
      this.totalResults.set(prodRes.results ?? prodRes.data.length);
      this.totalPages.set(prodRes.metadata?.numberOfPages ?? 1);
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Could not load subcategory products.'));
    } finally {
      this.loading.set(false);
    }
  }

  onSortChange(): void {
    this.currentPage.set(1);
    void this.loadSubcategory();
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    void this.loadSubcategory();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
