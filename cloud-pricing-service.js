const estimateCatalog = require('./data/cloud-pricing-estimates.json');

const CACHE_TTL_MS = 30 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 15000;
const cache = new Map();
const ENV = process.env;
const liveSources = {
  AWS: 'https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonS3/current/ap-south-1/index.json',
  Azure: 'https://prices.azure.com/api/retail/prices',
  GCP: 'https://cloudbilling.googleapis.com'
};
const awsStorageClasses = {
  standard: (attributes) => attributes.storageClass === 'General Purpose' && attributes.volumeType === 'Standard',
  infrequent: (attributes) => attributes.volumeType === 'Standard - Infrequent Access',
  archive: (attributes) => attributes.volumeType === 'IntelligentTieringDeepArchiveAccess',
  premium: (attributes) => attributes.volumeType === 'Express One Zone'
};
const azureStorageSkus = {
  standard: { sku: 'Hot LRS', product: /^Blob Storage$/ },
  infrequent: { sku: 'Cool LRS', product: /^Blob Storage$/ },
  archive: { sku: 'Archive LRS', product: /^Blob Storage$/ },
  premium: { sku: 'Premium LRS', product: /^Premium Block Blob(?: v2 Hierarchical Namespace)?$/ }
};
const googleCloudStorageServiceId = '95FF-2EF5-5EA1';
const googleStorageClasses = {
  standard: /standard storage/i,
  infrequent: /nearline storage/i,
  archive: /archive storage/i,
  premium: null
};
const googlePricingDocs = 'https://cloud.google.com/billing/docs/how-to/get-pricing-information-api';

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Pricing source returned HTTP ${response.status}.`);
  return response.json();
}

async function fetchAwsRate(tier) {
  const catalog = await fetchJson(liveSources.AWS);
  const products = Object.values(catalog.products || {});
  const product = products.find((item) =>
    item.productFamily === 'Storage'
    && item.attributes.location === 'Asia Pacific (Mumbai)'
    && awsStorageClasses[tier](item.attributes || {}));
  if (!product) throw new Error('No matching storage product is listed for AWS Mumbai.');

  const terms = Object.values(catalog.terms?.OnDemand?.[product.sku] || {});
  const dimensions = terms.flatMap((term) => Object.values(term.priceDimensions || {}))
    .filter((dimension) => dimension.unit === 'GB-Mo' && Number(dimension.beginRange) === 0)
    .sort((left, right) => Number(left.pricePerUnit?.USD) - Number(right.pricePerUnit?.USD));
  const rate = Number(dimensions[0]?.pricePerUnit?.USD);
  if (!Number.isFinite(rate) || rate <= 0) throw new Error('AWS catalog has no monthly storage rate for this product.');

  return {
    rate,
    note: product.attributes.volumeType,
    pricingType: 'live',
    source: liveSources.AWS,
    sourceLabel: 'AWS Price List',
    effectiveDate: catalog.publicationDate || null
  };
}

function buildAzurePricingUrl() {
  const url = new URL(liveSources.Azure);
  url.searchParams.set('currencyCode', 'USD');
  url.searchParams.set('$filter', "serviceName eq 'Storage' and armRegionName eq 'centralindia' and priceType eq 'Consumption'");
  return url.toString();
}

async function fetchAzureRate(tier) {
  const target = azureStorageSkus[tier];
  const items = [];
  let nextUrl = buildAzurePricingUrl();
  let pages = 0;
  while (nextUrl && pages < 10) {
    const page = await fetchJson(nextUrl);
    items.push(...(Array.isArray(page.Items) ? page.Items : []));
    nextUrl = page.NextPageLink || '';
    pages += 1;
  }
  if (nextUrl) throw new Error('Azure pricing catalog returned too many pages.');

  const candidates = items.filter((item) =>
    item.armRegionName === 'centralindia'
    && item.currencyCode === 'USD'
    && item.type === 'Consumption'
    && item.skuName === target.sku
    && target.product.test(item.productName || '')
    && item.meterName === `${target.sku} Data Stored`
    && item.unitOfMeasure === '1 GB/Month'
    && Number(item.tierMinimumUnits) === 0
    && Number(item.retailPrice) > 0);
  candidates.sort((left, right) => String(right.effectiveStartDate).localeCompare(String(left.effectiveStartDate)));
  const selected = candidates[0];
  const rate = Number(selected?.retailPrice);
  if (!Number.isFinite(rate) || rate <= 0) throw new Error('No matching storage product is listed for Azure Central India.');

  return {
    rate,
    note: selected.productName,
    pricingType: 'live',
    source: buildAzurePricingUrl(),
    sourceLabel: 'Azure Retail Prices API',
    effectiveDate: selected.effectiveStartDate || null
  };
}

async function fetchGoogleCloudRate(tier) {
  const apiKey = ENV.GOOGLE_CLOUD_BILLING_API_KEY;
  if (!apiKey) throw new Error('Set GOOGLE_CLOUD_BILLING_API_KEY in the local .env file to enable Google Cloud live prices.');
  if (!googleStorageClasses[tier]) throw new Error('Google Cloud does not publish a matching premium storage class.');

  const skus = [];
  let pageToken = '';
  let pages = 0;
  do {
    const url = new URL(`${liveSources.GCP}/v2beta/skus`);
    url.searchParams.set('key', apiKey);
    url.searchParams.set('pageSize', '5000');
    url.searchParams.set('filter', `service="services/${googleCloudStorageServiceId}"`);
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const page = await fetchJson(url);
    skus.push(...(Array.isArray(page.skus) ? page.skus : []));
    pageToken = page.nextPageToken || '';
    pages += 1;
  } while (pageToken && pages < 10);
  if (pageToken) throw new Error('Google Cloud returned too many storage SKU pages.');

  const candidates = skus.filter((sku) =>
    googleStorageClasses[tier].test(sku.displayName || '')
    && sku.geoTaxonomy?.type === 'REGIONAL'
    && sku.geoTaxonomy?.regionalMetadata?.region?.region === 'asia-south1');
  if (!candidates.length) throw new Error('No matching Google Cloud storage SKU is listed for Mumbai.');

  const priced = await Promise.all(candidates.map(async (sku) => {
    const url = new URL(`${liveSources.GCP}/v1beta/skus/${encodeURIComponent(sku.skuId)}/price`);
    url.searchParams.set('key', apiKey);
    url.searchParams.set('currencyCode', 'USD');
    const response = await fetchJson(url);
    const unit = response.rate?.unitInfo?.unit || '';
    const firstTier = response.rate?.tiers?.find((tierPrice) => {
      const startAmount = Number(tierPrice.startAmount?.value || 0);
      return startAmount === 0;
    });
    const listPrice = firstTier?.listPrice;
    const amount = Number(listPrice?.units || 0) + Number(listPrice?.nanos || 0) / 1e9;
    if (response.currencyCode !== 'USD' || !Number.isFinite(amount) || amount <= 0) return null;

    const rate = unit === 'GiBy.mo' ? amount / 1.073741824 : unit === 'By.mo' ? amount * 1e9 : amount;
    if (!Number.isFinite(rate) || rate <= 0) return null;
    return { sku, rate, unit };
  }));
  const selected = priced.filter(Boolean).sort((left, right) => left.rate - right.rate)[0];
  if (!selected) throw new Error('Google Cloud returned no usable monthly storage prices in USD.');

  return {
    rate: selected.rate,
    note: selected.sku.displayName,
    pricingType: 'live',
    source: googlePricingDocs,
    sourceLabel: 'Google Cloud Pricing API',
    effectiveDate: null,
    unit: 'GB/month'
  };
}

function estimateFor(tier, provider, reason = '') {
  const estimate = estimateCatalog[tier].find((item) => item.provider === provider);
  return {
    ...estimate,
    pricingType: estimate.rate === null ? 'unavailable' : 'estimate',
    source: null,
    sourceLabel: estimate.rate === null ? 'Not offered in supplied price list' : 'Supplied sample price list',
    effectiveDate: null,
    ...(reason ? { statusNote: reason } : {})
  };
}

async function getCloudPricing(tier) {
  if (!Object.hasOwn(estimateCatalog, tier)) {
    throw new Error('Choose a valid storage type.');
  }
  const cached = cache.get(tier);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) return cached.data;

  const estimates = estimateCatalog[tier].map((item) => estimateFor(tier, item.provider));
  const results = await Promise.allSettled([
    fetchAwsRate(tier),
    fetchAzureRate(tier),
    fetchGoogleCloudRate(tier)
  ]);
  const liveProviders = { AWS: results[0], Azure: results[1], GCP: results[2] };
  const providers = estimates.map((estimate) => {
    const result = liveProviders[estimate.provider];
    if (!result) return estimate;
    if (result.status === 'fulfilled') return { provider: estimate.provider, ...result.value };
    const reason = result.reason instanceof Error ? result.reason.message : 'Live price refresh failed.';
    return estimateFor(tier, estimate.provider, `${reason} Showing the supplied estimate.`);
  });
  const data = {
    tier,
    region: 'AWS Mumbai (ap-south-1); Azure Central India; Google Cloud Mumbai (asia-south1)',
    fetchedAt: new Date().toISOString(),
    cacheTtlMs: CACHE_TTL_MS,
    providers
  };
  cache.set(tier, { fetchedAt: Date.now(), data });
  return data;
}

module.exports = { getCloudPricing };
