'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  ArrowUpRight,
  Armchair,
  BookOpen,
  Bike,
  Headphones,
  Shirt,
  LampDesk,
  Search,
  SlidersHorizontal,
  MapPin,
  ShieldCheck,
  PackageCheck,
  Wallet,
  Star,
  UserRound,
  ShoppingBag,
  CircleCheck,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Heart,
  Flag,
  Quote,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useWishlist } from '../lib/wishlist';
import { authClient } from '../lib/auth-client';
import {
  api,
  price,
  conditionLabel,
  type Listing,
  type Category,
  type Catalog,
  type Review,
  type Testimonial,
} from '../lib/api';
import { Location } from './site';
import { ListingGallery } from './listing-gallery';
import { ActiveFilters } from './active-filters';
import { RelatedListings } from './related-listings';
import { RecentListings } from './recent-listings';
import { rememberListing } from '../lib/recent-listings';
import { CompareButton, CompareTray } from './comparison';

const icons: Record<string, typeof Headphones> = {
  electronics: Headphones,
  furniture: Armchair,
  fashion: Shirt,
  books: BookOpen,
  home: LampDesk,
  vehicles: Bike,
};

export function CategoryStrip({ categories }: { categories: Category[] }) {
  const reducedMotion = useReducedMotion();
  return (
    <div className="category-grid">
      {categories.map((c, index) => {
        const Icon = icons[c._id] || ShoppingBag;
        return (
          <motion.div
            key={c._id}
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.3, delay: index * 0.04 }}
            whileHover={reducedMotion ? undefined : { y: -3 }}
          >
            <Link href={'/browse?category=' + c._id} className="category-tile">
              <span className={'category-icon cat-' + c._id}>
                {c.image ? <img src={c.image} alt="" /> : <Icon size={25} strokeWidth={1.7} />}
              </span>
              <span>{c.name}</span>
              <small>Browse listings</small>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}

export function ListingCard({ item, index = 0 }: { item: Listing; index?: number }) {
  const { ids, toggle } = useWishlist();
  const saved = ids.includes(item._id);
  const reducedMotion = useReducedMotion();

  return (
    <motion.article
      className="listing-card"
      initial={reducedMotion ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.32, delay: Math.min(index, 7) * 0.04 }}
      whileHover={reducedMotion ? undefined : { y: -4 }}
    >
      <Link href={'/listings/' + item._id}>
        <div className="listing-image">
          <img src={item.images[0]} alt={item.title} />
          <span className="condition">{conditionLabel(item.condition)}</span>
        </div>
        <div className="listing-content">
          <div className="listing-meta">
            <div className="listing-category">{item.categoryId === 'home' ? 'Home Appliances' : item.categoryId}</div>
            <Location name={item.location} />
          </div>
          <h3>{item.title}</h3>
          <p className="listing-description">{item.description}</p>
          <div className="listing-bottom">
            <strong>{price(item.price)}</strong>
            <span className="card-detail">
              View details <ArrowRight size={14} />
            </span>
          </div>
        </div>
      </Link>
      <button
        className={'save-listing' + (saved ? ' saved' : '')}
        onClick={() => toggle(item._id)}
        aria-label={saved ? 'Remove ' + item.title + ' from wishlist' : 'Save ' + item.title}
        aria-pressed={saved}
      >
        <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
      </button>
      <div className="card-compare"><CompareButton id={item._id}/></div>
    </motion.article>
  );
}

export function Skeletons() {
  return (
    <div className="listing-grid">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="skeleton-card">
          <div />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}

export function Home() {
  const reducedMotion = useReducedMotion();
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Listing[] | null>(null);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api<Category[]>('/api/categories'),
      api<Catalog>('/api/listings?limit=4&featured=true'),
      api<{ data: Testimonial[] }>('/api/testimonials').catch(() => ({ data: [] })),
    ])
      .then(([c, l, t]) => {
        setCategories(c);
        setItems(l.items);
        setTestimonials(t.data || []);
      })
      .catch(() => setError('The marketplace could not be loaded. Please refresh to try again.'));
  }, []);

  return (
    <main>
      <div className="container">
        <motion.section
          className="hero"
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="hero-copy">
            <div className="hero-kicker">
              <Sparkles size={13} /> Bangladesh’s community marketplace
            </div>
            <h1>
              Good finds.
              <br />
              <span>Better stories.</span>
            </h1>
            <p>
              A little pre-loved, a lot to love. Discover unique finds and give the things you love a second life.
            </p>
            <div className="hero-actions">
              <Link href="/start-selling" className="button primary">
                Start selling <ArrowRight size={16} />
              </Link>
              <Link href="/browse" className="button outline">
                Explore listings <ArrowUpRight size={15} />
              </Link>
            </div>
            <div className="community-note">
              <span className="avatar-stack">
                <i>N</i>
                <i>A</i>
                <i>F</i>
              </span>{' '}
              Made for our community, by our community.
            </div>
          </div>
          <div className="hero-photo" aria-hidden="true" />
        </motion.section>
      </div>

      <section className="container section featured-section">
        <div className="section-head">
          <div>
            <div className="section-kicker">A few of our favorites</div>
            <h2>Featured finds</h2>
            <p>Great things are waiting for their next chapter.</p>
          </div>
          <Link className="text-link" href="/browse">
            View all listings <ArrowRight size={16} />
          </Link>
        </div>
        {error ? (
          <p className="error">{error}</p>
        ) : !items ? (
          <Skeletons />
        ) : items.length ? (
          <div className="listing-grid">
            {items.map((item, idx) => (
              <ListingCard key={item._id} item={item} index={idx} />
            ))}
          </div>
        ) : (
          <div className="empty">No listings yet. Check back soon.</div>
        )}
      </section>

      <section className="section categories-section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-kicker">Something for everyone</div>
              <h2>Explore by category</h2>
              <p>Find your next great find, one category at a time.</p>
            </div>
            <Link className="text-link" href="/categories">
              Browse everything <ArrowRight size={16} />
            </Link>
          </div>
          {categories.length > 0 ? (
            <CategoryStrip categories={categories} />
          ) : error ? (
            <p className="error">{error}</p>
          ) : (
            <div className="category-loading" />
          )}
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <div>
            <div className="section-kicker">Simple as that</div>
            <h2>Good things go around</h2>
            <p>A simple way to keep useful things in circulation.</p>
          </div>
        </div>
        <div className="steps-grid">
          {[
            [UserRound, 'Create an account', 'Choose a buyer or seller account.'],
            [ShoppingBag, 'Browse or list', 'Explore products or submit a listing for approval.'],
            [Wallet, 'Complete payment', 'Confirm your delivery details at checkout.'],
            [CircleCheck, 'Receive and review', 'Mark your order delivered and share feedback.'],
          ].map(([Icon, title, desc], i) => {
            const StepIcon = Icon as typeof UserRound;
            return (
              <motion.div
                className="step"
                key={i}
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.3, delay: i * 0.06 }}
              >
                <div className="step-top">
                  <StepIcon size={23} />
                  <span>0{i + 1}</span>
                </div>
                <h3>{title as string}</h3>
                <p>{desc as string}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="container section">
        <motion.div
          className="benefits"
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.35 }}
        >
          <h2>Why choose Bechedaw?</h2>
          <div>
            {[
              [ShieldCheck, 'Verified sellers'],
              [PackageCheck, 'Moderated listings'],
              [Wallet, 'Secure payments'],
              [Star, 'Community reviews'],
              [Sparkles, 'AI shopping assistant'],
            ].map(([Icon, title], i) => {
              const BenefitIcon = Icon as typeof Star;
              return (
                <span key={i}>
                  <BenefitIcon size={20} />
                  {title as string}
                </span>
              );
            })}
          </div>
        </motion.div>
      </section>

      {testimonials.length > 0 && (
        <section className="container section">
          <div className="section-head">
            <div>
              <div className="section-kicker">Trusted by buyers</div>
              <h2>Community voices</h2>
              <p>Verified reviews from delivered orders across Bangladesh.</p>
            </div>
          </div>
          <div className="testimonials-grid">
            {testimonials.map((t, i) => (
              <motion.blockquote
                key={t._id}
                className="testimonial-card"
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.3, delay: i * 0.06 }}
              >
                <div className="testimonial-top">
                  <Quote size={18} />
                  <span className="status-pill">
                    <Star size={12} /> {t.rating}/5
                  </span>
                </div>
                <p>{t.comment}</p>
                <footer>
                  <strong>{t.buyerName}</strong>
                  <small>{t.listingTitle}</small>
                </footer>
              </motion.blockquote>
            ))}
          </div>
        </section>
      )}

      <section className="container section">
        <motion.div
          className="sell-banner"
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.35 }}
        >
          <div>
            <h2>Give your good things a new home.</h2>
            <p>Learn how to join the community as a seller.</p>
          </div>
          <Link className="button primary" href="/start-selling">
            Start selling <ArrowRight size={18} />
          </Link>
        </motion.div>
      </section>
      <RecentListings/>
    </main>
  );
}

export function Browse() {
  const router = useRouter();
  const params = useSearchParams();
  const query = params.toString();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<Category[]>('/api/categories').then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    api<Catalog>('/api/listings?' + query + (query ? '&' : '') + 'limit=8')
      .then((x) => {
        if (live) setCatalog(x);
      })
      .catch(() => {
        if (live) setError('Listings could not be loaded. Please try again.');
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [query]);

  function navigate(values: URLSearchParams) {
    router.push('/browse' + (values.size ? '?' + values.toString() : ''));
  }

  function changePage(page: number) {
    const p = new URLSearchParams(query);
    p.set('page', String(page));
    navigate(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <main className="container page">
      <div className="page-title">
        <h1>Browse listings</h1>
        <p>Search the community marketplace and narrow down your finds.</p>
      </div>
      <div className="browse-layout">
        <form
          className="filter-bar"
          key={query}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const p = new URLSearchParams();
            f.forEach((v, k) => {
              if (String(v).trim()) p.set(k, String(v).trim());
            });
            navigate(p);
          }}
        >
          <div className="filter-heading">
            <strong>Filters</strong>
            <Link href="/browse">Clear all</Link>
          </div>
          <label className="filter-search">
            <span>Search</span>
            <div>
              <Search size={17} />
              <input name="q" defaultValue={params.get('q') || ''} placeholder="Product name or description" />
            </div>
          </label>
          <label>
            <span>Category</span>
            <select name="category" defaultValue={params.get('category') || ''}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Condition</span>
            <select name="condition" defaultValue={params.get('condition') || ''}>
              <option value="">Any condition</option>
              {['new', 'like-new', 'used', 'refurbished'].map((c) => (
                <option key={c} value={c}>
                  {conditionLabel(c)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Location</span>
            <input name="location" defaultValue={params.get('location') || ''} placeholder="City" />
          </label>
          <label>
            <span>Min price</span>
            <input type="number" min="0" name="min" defaultValue={params.get('min') || ''} placeholder="৳ 0" />
          </label>
          <label>
            <span>Max price</span>
            <input type="number" min="0" name="max" defaultValue={params.get('max') || ''} placeholder="No limit" />
          </label>
          <input type="hidden" name="sort" value={params.get('sort') || 'newest'} readOnly />
          <button className="button primary" type="submit">
            <SlidersHorizontal size={16} /> Apply
          </button>
        </form>

        <section className="browse-results">
          <CompareTray/>
          <div className="results-head">
            <span>{loading ? 'Loading listings' : (catalog?.total || 0) + ' listings found'}</span>
            <select
              aria-label="Sort listings"
              value={params.get('sort') || 'newest'}
              onChange={(e) => {
                const p = new URLSearchParams(query);
                p.set('sort', e.target.value);
                p.delete('page');
                navigate(p);
              }}
            >
              <option value="newest">Newest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="popular">Most viewed</option>
            </select>
          </div>
          <ActiveFilters query={query} categories={categories}/>
          {loading ? (
            <Skeletons />
          ) : error ? (
            <div className="empty">
              {error} <button onClick={() => router.refresh()}>Refresh</button>
            </div>
          ) : !catalog?.items.length ? (
            <div className="empty">No matching listings. Try changing your filters.</div>
          ) : (
            <div className="listing-grid">
              {catalog.items.map((item, idx) => (
                <ListingCard key={item._id} item={item} index={idx} />
              ))}
            </div>
          )}
          {!loading && catalog && catalog.pages > 1 && (
            <nav className="pagination" aria-label="Listings pagination">
              <button disabled={catalog.page <= 1} onClick={() => changePage(catalog.page - 1)}>
                <ChevronLeft size={17} /> Previous
              </button>
              <span aria-live="polite">
                Page {catalog.page} of {catalog.pages}
              </span>
              <button disabled={catalog.page >= catalog.pages} onClick={() => changePage(catalog.page + 1)}>
                Next <ChevronRight size={17} />
              </button>
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}

export function Detail({ id }: { id: string }) {
  const { data: session } = authClient.useSession();
  const [item, setItem] = useState<Listing | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [error, setError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading description');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const { ids, toggle } = useWishlist();

  useEffect(() => { if (item) rememberListing(item); }, [item]);

  useEffect(() => {
    api<Listing>('/api/listings/' + encodeURIComponent(id))
      .then(setItem)
      .catch(() => setError('This listing could not be found.'));
    api<{ data: Review[] }>('/api/listings/' + encodeURIComponent(id) + '/reviews')
      .then((res) => setReviews(res.data || []))
      .catch(() => {});
  }, [id]);

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    setReportBusy(true);
    try {
      await api('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId: id, reason: reportReason, details: reportDetails.trim() }),
      });
      setReportOpen(false);
      setReportDetails('');
      window.dispatchEvent(new CustomEvent('bechedaw-toast', { detail: 'Report submitted for admin review' }));
    } catch (cause) {
      window.dispatchEvent(
        new CustomEvent('bechedaw-toast', { detail: cause instanceof Error ? cause.message : 'Unable to submit report' })
      );
    } finally {
      setReportBusy(false);
    }
  }

  return (
    <main className="container page">
      <Link href="/browse" className="text-link">
        <ChevronLeft size={17} /> Back to listings
      </Link>
      {error ? (
        <div className="empty">{error}</div>
      ) : !item ? (
        <Skeletons />
      ) : (
        <>
          <div className="detail">
            <ListingGallery key={item._id} images={item.images} title={item.title}/>
            <div className="detail-copy">
              <span className="detail-category">
                {item.categoryId} · {conditionLabel(item.condition)}
              </span>
              <h1>{item.title}</h1>
              <strong className="detail-price">{price(item.price)}</strong>
              <div className="detail-meta">
                <span>
                  <MapPin size={16} /> {item.location}
                </span>
                <span>{item.views} views</span>
              </div>
              <h2>About this item</h2>
              <p>{item.description}</p>
              <div className="seller-line">
                <ShieldCheck size={21} /> Seller · {item.sellerName}
              </div>
              <div className="detail-actions">
                <Link href={'/checkout/' + item._id} className="button primary">
                  Buy now <ArrowRight size={16} />
                </Link>
                <button className="button outline" onClick={() => toggle(item._id)}>
                  <Heart size={16} /> {ids.includes(item._id) ? 'Saved' : 'Wishlist'}
                </button>
              </div>
              {session?.user && (
                <button type="button" className="report-link" onClick={() => setReportOpen((v) => !v)}>
                  <Flag size={14} /> {reportOpen ? 'Cancel report' : 'Report listing'}
                </button>
              )}
              {reportOpen && (
                <form className="report-form" onSubmit={submitReport}>
                  <label>
                    Reason
                    <select value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                      <option>Misleading description</option>
                      <option>Suspicious pricing</option>
                      <option>Prohibited item</option>
                      <option>Other</option>
                    </select>
                  </label>
                  <label>
                    Details
                    <textarea
                      rows={2}
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      placeholder="Add brief context for moderators"
                    />
                  </label>
                  <button className="button outline" disabled={reportBusy}>
                    {reportBusy ? 'Sending…' : 'Submit report'}
                  </button>
                </form>
              )}
            </div>
          </div>
          <section className="dashboard-box detail-reviews">
            <h2>Buyer reviews ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <p className="muted-copy">No reviews for this item yet.</p>
            ) : (
              reviews.map((rev) => (
                <div className="sample-row" key={rev._id}>
                  <div>
                    <strong>{rev.buyerName}</strong>
                    <small>{rev.comment}</small>
                  </div>
                  <span className="status-pill">
                    <Star size={12} /> {rev.rating}/5
                  </span>
                </div>
              ))
            )}
          </section>
          <RelatedListings key={item._id} category={item.categoryId} currentId={item._id}/>
        </>
      )}
    </main>
  );
}

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api<Category[]>('/api/categories')
      .then(setCategories)
      .catch(() => setError(true));
  }, []);

  return (
    <main className="container page">
      <div className="page-title">
        <h1>Categories</h1>
        <p>Explore the marketplace by the things you need.</p>
      </div>
      {error ? (
        <div className="empty">Categories could not be loaded.</div>
      ) : categories ? (
        <CategoryStrip categories={categories} />
      ) : (
        <div className="category-loading" />
      )}
    </main>
  );
}

export function WishlistPage() {
  const { ids } = useWishlist();
  const [items, setItems] = useState<Listing[] | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all(ids.map((id) => api<Listing>('/api/listings/' + encodeURIComponent(id)).catch(() => null))).then(
      (values) => {
        if (live) setItems(values.filter((x): x is Listing => !!x));
      }
    );
    return () => {
      live = false;
    };
  }, [ids]);

  return (
    <main className="container page">
      <div className="page-title">
        <h1>Saved listings</h1>
        <p>Your wishlist on this account and device.</p>
      </div>
      {!items ? (
        <Skeletons />
      ) : items.length ? (
        <div className="listing-grid">
          {items.map((item, idx) => (
            <ListingCard key={item._id} item={item} index={idx} />
          ))}
        </div>
      ) : (
        <div className="empty">
          No saved listings yet.{' '}
          <Link href="/browse" className="text-link">
            Explore listings <ArrowRight size={16} />
          </Link>
        </div>
      )}
    </main>
  );
}
