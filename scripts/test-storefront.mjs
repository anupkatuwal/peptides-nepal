import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');

async function run() {
  console.log('Running storefront & bundle-budget smoke tests...');

  // 1. Verify WebP image conversion in src/assets/images
  const srcImagesDir = path.join(ROOT, 'src', 'assets', 'images');
  const walkFiles = (dir) => {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walkFiles(full));
      else out.push(full);
    }
    return out;
  };
  const imageFiles = walkFiles(srcImagesDir);
  const leftoverJpgs = imageFiles.filter((f) => /\.(jpe?g|png)$/i.test(f));
  assert.equal(leftoverJpgs.length, 0, `Unexpected non-WebP images in src/assets/images: ${leftoverJpgs.join(', ')}`);
  const webpFiles = imageFiles.filter((f) => f.endsWith('.webp'));
  assert.ok(webpFiles.length >= 9, `Expected at least 9 WebP images, found ${webpFiles.length}`);

  // 2. Verify Vite SSR module invariants (catalogue, SEO, no banned claims/personal email)
  const vite = await createServer({
    root: ROOT,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
  });

  try {
    const [
      { INITIAL_PRODUCTS, INITIAL_QUIZ },
      { DEFAULT_SITE_URL, VIEW_META },
      { selectDailyQuizQuestions },
      { NEPAL_LOCATIONS, ORGANIZATION_AREA_SERVED },
      { buildSocialUtmUrl, SOCIAL_SAME_AS },
      { isDirectoryOnlyProduct, resolveOutboundPharmacyLink, LEGAL_WELLNESS_SUPPLEMENTS },
      { inspectReferralSource },
    ] = await Promise.all([
      vite.ssrLoadModule('/src/data/initialData.ts'),
      vite.ssrLoadModule('/src/lib/seo.ts'),
      vite.ssrLoadModule('/src/lib/dailyQuiz.ts'),
      vite.ssrLoadModule('/src/lib/locations.ts'),
      vite.ssrLoadModule('/src/lib/socialUtm.ts'),
      vite.ssrLoadModule('/src/lib/directoryConfig.ts'),
      vite.ssrLoadModule('/src/lib/analytics.ts'),
    ]);

    assert.ok(Array.isArray(INITIAL_PRODUCTS) && INITIAL_PRODUCTS.length > 0, 'INITIAL_PRODUCTS must be non-empty');
    for (const product of INITIAL_PRODUCTS) {
      assert.ok(product.id && product.name && product.slug, `Product missing required identity fields: ${JSON.stringify(product.id)}`);
      const hasValidPrice =
        product.priceOnRequest === true ||
        (typeof product.priceNpr === 'number' && product.priceNpr > 0) ||
        (typeof product.priceInr === 'number' && product.priceInr > 0);
      assert.ok(hasValidPrice, `Invalid priceInr/priceNpr for ${product.id}`);
      const serialized = JSON.stringify(product);
      assert.ok(!serialized.includes('Batch / COA Verified'), `Banned claim found in ${product.id}`);
      assert.ok(!serialized.includes('99% HPLC'), `Banned HPLC claim found in ${product.id}`);
      assert.ok(!serialized.includes('katuwalanup@gmail.com'), `Personal email leaked in ${product.id}`);
      assert.equal(isDirectoryOnlyProduct(product), true, `Prescription/peptide product ${product.id} must be directory-only`);
    }

    assert.ok(Array.isArray(INITIAL_QUIZ) && INITIAL_QUIZ.length >= 15, 'INITIAL_QUIZ preset should have at least 15 questions');
    const dayA = selectDailyQuizQuestions(INITIAL_QUIZ, new Date('2026-12-25T10:00:00Z'), 5);
    const dayB = selectDailyQuizQuestions(INITIAL_QUIZ, new Date('2026-12-26T10:00:00Z'), 5);
    assert.equal(dayA.length, 5, 'Daily quiz must display at most 5 questions');
    assert.equal(dayB.length, 5, 'Daily quiz must display at most 5 questions');
    assert.notDeepEqual(
      dayA.map((q) => q.id),
      dayB.map((q) => q.id),
      'Daily quiz must rotate questions across different days'
    );

    assert.equal(DEFAULT_SITE_URL, 'https://anabolicsnepal.store', 'DEFAULT_SITE_URL must match production domain');
    assert.ok(VIEW_META.home && VIEW_META.shop && VIEW_META.locations && VIEW_META.contact, 'VIEW_META must define core routes including locations');

    // Verify Nepal Tier 1–3 locations, social entity graph, UTM builder, outbound rel, wellness separation, and AI referral detection
    assert.equal(NEPAL_LOCATIONS.length, 17, 'Expected 17 Tier 1–3 Nepal cities');
    assert.ok(ORGANIZATION_AREA_SERVED.length >= 18, 'ORGANIZATION_AREA_SERVED must include Nepal + 17 cities');
    assert.equal(SOCIAL_SAME_AS.length, 3, 'SOCIAL_SAME_AS must include Instagram, Facebook, and TikTok');
    const utmSample = buildSocialUtmUrl({ path: '/locations/', source: 'tiktok', campaign: 'kathmandu' });
    assert.equal(
      utmSample,
      'https://anabolicsnepal.store/locations/?utm_source=tiktok&utm_medium=social&utm_campaign=kathmandu'
    );
    const outbound = resolveOutboundPharmacyLink();
    assert.ok(outbound.rel.includes('noopener') && outbound.rel.includes('noreferrer') && outbound.rel.includes('nofollow'));
    assert.equal(LEGAL_WELLNESS_SUPPLEMENTS.length, 4, 'Expected 4 separated legal wellness supplement categories');
    const aiRef = inspectReferralSource('', 'https://www.perplexity.ai/search?q=peptides+nepal', '/guides/');
    assert.equal(aiRef.category, 'ai_search');
    assert.equal(aiRef.source, 'perplexity');
  } finally {
    await vite.close();
  }

  // 3. Verify production bundle budget & code splitting in dist/assets
  assert.ok(fs.existsSync(ASSETS_DIR), 'dist/assets directory missing — run npm run build first');
  const assetFiles = fs.readdirSync(ASSETS_DIR);
  const jsFiles = assetFiles.filter((f) => f.endsWith('.js'));

  const entryJs = jsFiles.find((f) => f.startsWith('index-'));
  assert.ok(entryJs, 'Main index-*.js entry chunk missing');
  const entrySize = fs.statSync(path.join(ASSETS_DIR, entryJs)).size;
  assert.ok(
    entrySize < 500 * 1024,
    `Main entry chunk ${entryJs} is ${(entrySize / 1024).toFixed(1)} KB, expected < 500 KB`
  );
  for (const jsFile of jsFiles) {
    const size = fs.statSync(path.join(ASSETS_DIR, jsFile)).size;
    assert.ok(size < 500 * 1024, `Chunk ${jsFile} is ${(size / 1024).toFixed(1)} KB, expected < 500 KB`);
  }

  const lazyExpected = ['ShopPage-', 'LocationsPage-', 'ProductDetailPage-', 'AdminDashboardPage-', 'vendor-firestore-', 'vendor-firebase-', 'vendor-react-'];
  for (const prefix of lazyExpected) {
    assert.ok(
      jsFiles.some((f) => f.startsWith(prefix)),
      `Expected split chunk starting with ${prefix} in dist/assets`
    );
  }

  console.log(`PASS: ${webpFiles.length} WebP assets verified, directory/locations/UTM/analytics & SEO invariants passed, main entry ${entryJs} is ${(entrySize / 1024).toFixed(1)} KB (< 500 KB), ${jsFiles.length} JS chunks generated.`);
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
