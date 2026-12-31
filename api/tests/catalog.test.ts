import test from 'node:test';
import assert from 'node:assert/strict';
import { listCatalog, getListing, getCategories, getCategorySummaries } from '../src/modules/catalog/catalog.repository.js';
test('catalog supports pagination and featured listings', async () => {
  const first = await listCatalog({page:1,limit:4,featured:true});
  assert.equal(first.items.length,4);
  assert.ok(first.items.every(item => item.isFeatured));
  const next = await listCatalog({page:2,limit:4});
  assert.equal(next.page,2);
  assert.ok(next.items.length > 0);
});
test('catalog filters and sorts by price', async () => {
  const result = await listCatalog({page:1,limit:20,category:'electronics',max:10000,sort:'price-asc'});
  assert.ok(result.items.length > 0);
  assert.ok(result.items.every(item => item.categoryId === 'electronics' && item.price <= 10000));
  assert.deepEqual(result.items.map(item => item.price),result.items.map(item => item.price).sort((a,b) => a-b));
});
test('listing details and categories are available', async () => {
  assert.ok(await getListing('listing-1'));
  assert.equal(await getListing('missing'),null);
  assert.ok((await getCategories()).length > 0);
});

test('category summaries reflect available listing counts and starting prices', async () => {
  const summaries = await getCategorySummaries();
  for (const summary of summaries) {
    const catalog = await listCatalog({ page: 1, limit: 1, category: summary.categoryId, sort: 'price-asc' });
    assert.equal(summary.count, catalog.total);
    assert.equal(summary.lowestPrice, catalog.items[0]?.price ?? null);
  }
});
