import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BrandSummary, CatalogProduct, CategorySummary } from '../../core/models/catalog.model';
import { CatalogService } from '../../core/services/catalog.service';
import { ToastService } from '../../core/services/toast.service';
import { extractApiError } from '../../core/utils/http-error.util';
import { ProductTileComponent } from '../../shared/components/product-tile/product-tile.component';

interface HeroSlide {
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaLink: string;
  queryParams?: Record<string, string>;
  themeClass: string;
}

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [FormsModule, RouterLink, ProductTileComponent],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.css',
})
export class HomePageComponent implements OnInit, OnDestroy {
  private readonly catalog = inject(CatalogService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly categories = signal<CategorySummary[]>([]);
  readonly brands = signal<BrandSummary[]>([]);
  readonly allProducts = signal<CatalogProduct[]>([]);
  readonly activeTab = signal<'all' | 'top-rated' | string>('all');
  readonly activeSlide = signal(0);
  readonly newsletterDone = signal(false);
  readonly catTrack = viewChild<ElementRef<HTMLElement>>('catTrack');
  newsletterEmail = '';

  private slideTimer: number | null = null;

  readonly slides: HeroSlide[] = [
    {
      badge: 'New Season Collection',
      title: 'Everything You Need, Delivered Fresh',
      subtitle:
        'Explore top electronics, fashion, and everyday picks with fast nationwide delivery.',
      ctaLabel: 'Shop All Products',
      ctaLink: '/products',
      themeClass: 'slide-emerald',
    },
    {
      badge: 'Tech & Gadgets',
      title: 'Upgrade Your Gear With Top Brands',
      subtitle: 'Discover high-rated electronics from Apple, Samsung, Dell, and more.',
      ctaLabel: 'Browse Electronics',
      ctaLink: '/products',
      queryParams: { sort: '-ratingsAverage' },
      themeClass: 'slide-slate',
    },
    {
      badge: 'Best Sellers',
      title: 'Up to 40% Off Popular Styles',
      subtitle: 'Enjoy special savings on trending apparel, footwear, and accessories.',
      ctaLabel: 'View Best Sellers',
      ctaLink: '/products',
      queryParams: { sort: '-sold' },
      themeClass: 'slide-teal',
    },
  ];

  readonly populatedCategories = computed(() => {
    const names = new Set(
      this.allProducts()
        .map((p) => p.category?._id)
        .filter(Boolean),
    );
    return this.categories().filter((cat) => names.has(cat._id));
  });

  readonly filteredFeatured = computed(() => {
    const tab = this.activeTab();
    const list = this.allProducts();
    if (tab === 'all') return list.slice(0, 12);
    if (tab === 'top-rated') {
      return [...list]
        .sort((a, b) => (b.ratingsAverage ?? 0) - (a.ratingsAverage ?? 0))
        .slice(0, 12);
    }
    return list.filter((p) => p.category?._id === tab).slice(0, 12);
  });

  readonly electronicsCategoryId = computed(
    () => this.categories().find((c) => c.name === 'Electronics')?._id ?? '',
  );

  readonly fashionCategoryId = computed(
    () => this.categories().find((c) => c.name === "Women's Fashion")?._id ?? '',
  );

  ngOnInit(): void {
    void this.loadHomeData();
    this.startAutoSlide();
  }

  ngOnDestroy(): void {
    this.stopAutoSlide();
  }

  async loadHomeData(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set('');
    try {
      const [productsRes, categoriesRes, brandsRes] = await Promise.all([
        this.catalog.fetchProducts({ limit: 40 }),
        this.catalog.fetchCategories(20),
        this.catalog.fetchBrands(1, 12),
      ]);
      this.allProducts.set(productsRes.data);
      this.categories.set(categoriesRes.data);
      this.brands.set(brandsRes.data);
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Could not load storefront highlights.'));
    } finally {
      this.loading.set(false);
    }
  }

  stepSlide(delta: number): void {
    this.activeSlide.update((idx) => (idx + delta + this.slides.length) % this.slides.length);
  }

  startAutoSlide(): void {
    this.stopAutoSlide();
    this.slideTimer = window.setInterval(() => this.stepSlide(1), 5500);
  }

  stopAutoSlide(): void {
    if (this.slideTimer !== null) {
      window.clearInterval(this.slideTimer);
      this.slideTimer = null;
    }
  }

  scrollTrack(direction: number): void {
    const el = this.catTrack()?.nativeElement;
    if (el) {
      el.scrollBy({ left: direction * 340, behavior: 'smooth' });
    }
  }

  submitNewsletter(): void {
    const email = this.newsletterEmail.trim();
    if (!email) return;
    this.newsletterDone.set(true);
    this.newsletterEmail = '';
    this.toast.success('Subscribed to FreshCart updates!');
  }
}
