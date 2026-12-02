import { Component, EventEmitter, Output, computed, input } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  template: `
    @if (totalPages() > 1) {
      <nav class="pager" aria-label="Pagination">
        <button
          type="button"
          class="pager-btn"
          [disabled]="currentPage() <= 1"
          (click)="selectPage(currentPage() - 1)"
        >
          Previous
        </button>
        @for (p of pages(); track p) {
          <button
            type="button"
            class="pager-num"
            [class.active]="p === currentPage()"
            (click)="selectPage(p)"
          >
            {{ p }}
          </button>
        }
        <button
          type="button"
          class="pager-btn"
          [disabled]="currentPage() >= totalPages()"
          (click)="selectPage(currentPage() + 1)"
        >
          Next
        </button>
      </nav>
    }
  `,
  styles: [
    `
      .pager {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-items: center;
        gap: 8px;
        margin-top: 32px;
      }
      .pager-btn,
      .pager-num {
        min-width: 38px;
        height: 38px;
        padding: 0 12px;
        border: 1px solid var(--border);
        border-radius: 8px;
        background: #fff;
        color: var(--ink);
        font-size: 0.85rem;
        font-weight: 600;
        cursor: pointer;
      }
      .pager-num.active {
        background: var(--brand);
        border-color: var(--brand);
        color: #fff;
      }
      .pager-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
    `,
  ],
})
export class PaginationComponent {
  readonly currentPage = input(1);
  readonly totalPages = input(1);
  @Output() pageChange = new EventEmitter<number>();

  readonly pages = computed(() => {
    const total = this.totalPages();
    return Array.from({ length: total }, (_, idx) => idx + 1);
  });

  selectPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    this.pageChange.emit(page);
  }
}
