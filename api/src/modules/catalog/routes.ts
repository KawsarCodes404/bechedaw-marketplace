import { Router } from 'express';
import { getCategories, getListing, listCatalog } from './repository.js';
export const catalogRouter = Router();
catalogRouter.get('/categories', async (_req, res) => res.json(await getCategories()));
catalogRouter.get('/listings', async (req, res) => {
  const str = (key: string) => typeof req.query[key] === 'string' ? (req.query[key] as string).trim().slice(0, 100) : undefined;
  const num = (key: string) => { const value = str(key); return value && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : undefined; };
  res.json(await listCatalog({ q: str('q'), category: str('category'), condition: str('condition'), location: str('location'), min: num('min'), max: num('max'), sort: str('sort'), featured: str('featured') === 'true', page: Math.max(1, Math.floor(num('page') || 1)), limit: Math.min(100, Math.max(1, Math.floor(num('limit') || 8))) }));
});
catalogRouter.get('/listings/:id', async (req, res) => {
  const listing = await getListing(req.params.id);
  if (!listing) { res.status(404).json({ message: 'Listing not found' }); return; }
  res.json(listing);
});
