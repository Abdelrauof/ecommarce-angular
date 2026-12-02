import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  CatalogProduct,
  CategorySummary,
  SubcategorySummary,
} from '../../core/models/catalog.model';
import { CatalogService } from '../../core/services/catalog.service';
import { extractApiError } from '../../core/utils/http-error.util';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { ProductTileComponent } from '../../shared/components/product-tile/product-tile.component';

@Component({
  selector: 'app-category-details-page',
  standalone: true,
  imports: [FormsModule, RouterLink, ProductTileComponent, PaginationComponent],
  templateUrl: './category-details-page.component.html',
  styleUrl: './category-details-page.component.css',
})
export class CategoryDetailsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly catalog = inject(CatalogService);

  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly category = signal<CategorySummary | null>(null);
  readonly subcategories = signal<SubcategorySummary[]>([]);
  readonly products = signal<CatalogProduct[]>([]);
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalResults = signal(0);

  sortBy = '-sold';
  private categoryId = '';

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.categoryId = params.get('id') ?? '';
      this.currentPage.set(1);
      if (this.categoryId) {
        void this.loadDetails();
      }
    });
  }

  async loadDetails(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set('');
    try {
      const [cat, subs, prodRes] = await Promise.all([
        this.catalog.fetchCategoryById(this.categoryId),
        this.catalog.fetchCategorySubcategories(this.categoryId),
        this.catalog.fetchProducts({
          categoryId: this.categoryId,
          page: this.currentPage(),
          limit: 20,
          sort: this.sortBy || undefined,
        }),
      ]);
      this.category.set(cat);
      this.subcategories.set(subs);
      this.products.set(prodRes.data);
      this.totalResults.set(prodRes.results ?? prodRes.data.length);
      this.totalPages.set(prodRes.metadata?.numberOfPages ?? 1);
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Could not load category details.'));
    } finally {
      this.loading.set(false);
    }
  }

  onSortChange(): void {
    this.currentPage.set(1);
    void this.loadDetails();
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    void this.loadDetails();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
