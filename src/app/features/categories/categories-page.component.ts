import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CategorySummary, SubcategorySummary } from '../../core/models/catalog.model';
import { CatalogService } from '../../core/services/catalog.service';
import { extractApiError } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-categories-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './categories-page.component.html',
  styleUrl: './categories-page.component.css',
})
export class CategoriesPageComponent implements OnInit {
  private readonly catalog = inject(CatalogService);

  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly categories = signal<CategorySummary[]>([]);
  readonly subcategoriesByCategory = signal<Record<string, SubcategorySummary[]>>({});

  ngOnInit(): void {
    void this.loadAll();
  }

  async loadAll(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set('');
    try {
      const [catsRes, subsRes] = await Promise.all([
        this.catalog.fetchCategories(50),
        this.catalog.fetchSubcategories(100),
      ]);
      this.categories.set(catsRes.data);

      const grouped: Record<string, SubcategorySummary[]> = {};
      for (const sub of subsRes.data) {
        const catId = typeof sub.category === 'string' ? sub.category : sub.category._id;
        if (!grouped[catId]) grouped[catId] = [];
        grouped[catId].push(sub);
      }
      this.subcategoriesByCategory.set(grouped);
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Could not load categories.'));
    } finally {
      this.loading.set(false);
    }
  }

  getSubcategories(categoryId: string): SubcategorySummary[] {
    return this.subcategoriesByCategory()[categoryId] ?? [];
  }
}
