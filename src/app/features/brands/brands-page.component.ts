import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BrandSummary } from '../../core/models/catalog.model';
import { CatalogService } from '../../core/services/catalog.service';
import { extractApiError } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-brands-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './brands-page.component.html',
  styleUrl: './brands-page.component.css',
})
export class BrandsPageComponent implements OnInit {
  private readonly catalog = inject(CatalogService);

  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly allBrands = signal<BrandSummary[]>([]);
  readonly searchText = signal('');

  readonly visibleBrands = computed(() => {
    const q = this.searchText().trim().toLowerCase();
    if (!q) return this.allBrands();
    return this.allBrands().filter((b) => b.name.toLowerCase().includes(q));
  });

  ngOnInit(): void {
    void this.loadBrands();
  }

  async loadBrands(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set('');
    try {
      const list = await this.catalog.fetchAllBrands();
      this.allBrands.set(list);
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Could not load brands.'));
    } finally {
      this.loading.set(false);
    }
  }
}
