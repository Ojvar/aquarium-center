<template>
  <q-page>
    <!-- Hero -->
    <section class="hero ocean-gradient">
      <div class="aq-page hero-grid">
        <div class="hero-copy">
          <div class="eyebrow"><q-icon name="auto_awesome" /> {{ t('home.eyebrow') }}</div>
          <h1 class="hero-title">{{ t('home.title') }}</h1>
          <p class="hero-sub">{{ t('home.subtitle') }}</p>
          <div class="row q-gutter-sm q-mt-lg">
            <q-btn unelevated rounded no-caps size="lg" color="accent" text-color="dark" icon="view_in_ar" :label="t('home.ctaBuild')" :to="{ name: 'builder' }" data-test="hero-build" />
            <q-btn outline rounded no-caps size="lg" color="white" icon="storefront" :label="t('home.ctaShop')" :to="{ name: 'shop' }" />
          </div>
          <div class="hero-stats row q-gutter-lg q-mt-xl">
            <div><b>{{ formatNumber(catalog.items.length) }}+</b><span>{{ t('home.statProducts') }}</span></div>
            <div><b>{{ formatNumber(5) }}</b><span>{{ t('home.statThemes') }}</span></div>
            <div><b>3D</b><span>{{ t('home.statRealtime') }}</span></div>
          </div>
        </div>
        <div class="hero-visual">
          <div class="frame">
            <div class="frame-bar"><span /><span /><span /></div>
            <img v-if="heroImage" :src="heroImage" :alt="t('home.heroAlt')" />
            <div v-else class="frame-placeholder flex flex-center"><q-spinner-puff color="white" size="48px" /></div>
            <div class="floating-card price-card">
              <q-icon name="sell" color="primary" />
              <div>
                <div class="text-caption text-muted">{{ t('home.livePrice') }}</div>
                <div class="text-weight-bold tabular">{{ heroPrice }}</div>
              </div>
            </div>
            <div class="floating-card undo-card">
              <q-icon name="undo" color="primary" /><q-icon name="redo" color="primary" />
              <span class="text-caption">{{ t('home.undoRedo') }}</span>
            </div>
          </div>
        </div>
      </div>
      <svg class="wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40c240 40 480 40 720 0s480-40 720 0v40H0z" fill="#f4f8fb" /></svg>
    </section>

    <!-- Features -->
    <section class="aq-page">
      <div class="text-center q-mb-xl">
        <h2 class="section-heading">{{ t('home.featuresTitle') }}</h2>
        <p class="aq-subtitle">{{ t('home.featuresSubtitle') }}</p>
      </div>
      <div class="features">
        <div v-for="f in features" :key="f.key" class="aq-card feature">
          <div class="feature-icon"><q-icon :name="f.icon" size="26px" /></div>
          <div class="text-subtitle1 text-weight-bold q-mt-md">{{ t('home.features.' + f.key + '.title') }}</div>
          <div class="text-muted q-mt-xs">{{ t('home.features.' + f.key + '.text') }}</div>
        </div>
      </div>
    </section>

    <!-- Themes -->
    <section class="aq-page q-pt-none">
      <div class="row items-end justify-between q-mb-md">
        <div>
          <h2 class="section-heading">{{ t('home.themesTitle') }}</h2>
          <p class="aq-subtitle q-mb-none">{{ t('home.themesSubtitle') }}</p>
        </div>
      </div>
      <div class="themes">
        <router-link v-for="th in THEMES" :key="th.id" :to="{ name: 'builder', query: { theme: th.id } }" class="theme-card" :class="'theme-' + th.id">
          <q-icon :name="th.icon" size="30px" />
          <div class="text-weight-bold q-mt-sm">{{ t('themes.' + th.id + '.name') }}</div>
          <div class="text-caption">{{ t('themes.' + th.id + '.text') }}</div>
        </router-link>
      </div>
    </section>

    <!-- Featured designs -->
    <section class="aq-page q-pt-none">
      <div class="row items-end justify-between q-mb-md">
        <div>
          <h2 class="section-heading">{{ t('home.galleryTitle') }}</h2>
          <p class="aq-subtitle q-mb-none">{{ t('home.gallerySubtitle') }}</p>
        </div>
        <q-btn flat no-caps color="primary" icon-right="arrow_forward" :label="t('common.viewAll')" :to="{ name: 'gallery' }" class="rtl-flip-icon" />
      </div>
      <StateView :loading="galleryLoading" :empty="!featured.length">
        <div class="grid-3">
          <DesignCard
            v-for="e in featured"
            :key="e.id"
            :design="e.design"
            :title="e.title"
            :subtitle="t('gallery.by', { name: e.authorName })"
            :entry-id="e.id"
            :to="{ name: 'gallery-entry', params: { id: e.id } }"
          >
            <template #chips>
              <q-badge v-if="e.kind === 'official'" color="secondary" :label="t('gallery.official')" />
            </template>
          </DesignCard>
        </div>
      </StateView>
    </section>

    <!-- Popular products -->
    <section class="aq-page q-pt-none">
      <div class="row items-end justify-between q-mb-md">
        <div>
          <h2 class="section-heading">{{ t('home.popularTitle') }}</h2>
          <p class="aq-subtitle q-mb-none">{{ t('home.popularSubtitle') }}</p>
        </div>
        <q-btn flat no-caps color="primary" icon-right="arrow_forward" :label="t('common.viewAll')" :to="{ name: 'shop' }" />
      </div>
      <div class="product-grid">
        <ProductCard v-for="p in popular" :key="p.id" :product="p" />
      </div>
    </section>

    <!-- CTA -->
    <section class="aq-page q-pt-none">
      <div class="cta ocean-gradient">
        <div>
          <h2 class="text-h5 text-weight-bold q-my-none">{{ t('home.ctaTitle') }}</h2>
          <p class="q-mt-sm q-mb-none cta-text">{{ t('home.ctaText') }}</p>
        </div>
        <q-btn unelevated rounded no-caps size="lg" color="accent" text-color="dark" icon="casino" :label="t('home.ctaRandom')" :to="{ name: 'builder', query: { random: '1' } }" />
      </div>
    </section>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { GalleryEntry } from '@/types';
import { THEMES } from '@/data/themes';
import ProductCard from '@/components/shop/ProductCard.vue';
import DesignCard from '@/components/gallery/DesignCard.vue';
import StateView from '@/components/common/StateView.vue';
import { useApi } from '@/services';
import { useCatalogStore } from '@/stores/catalog';
import { useDesignThumbsStore } from '@/stores/designThumbs';
import { computePriceLines, sumLines } from '@/utils/pricing';
import { formatNumber, formatPrice } from '@/utils/format';

const { t } = useI18n();
const api = useApi();
const catalog = useCatalogStore();
const thumbs = useDesignThumbsStore();
const entries = ref<GalleryEntry[]>([]);
const galleryLoading = ref(true);

const features = [
  { key: 'builder', icon: 'view_in_ar' },
  { key: 'price', icon: 'calculate' },
  { key: 'compat', icon: 'verified' },
  { key: 'delivery', icon: 'local_shipping' },
];

const featured = computed(() => entries.value.filter((e) => e.featured).slice(0, 3));
const hero = computed(() => entries.value.find((e) => e.id === 'g_official_nature') ?? entries.value[0]);
const heroImage = computed(() => (hero.value ? thumbs.get(hero.value.design) : null));
const heroPrice = computed(() =>
  hero.value ? formatPrice(sumLines(computePriceLines(hero.value.design, (id) => catalog.get(id), catalog.tankPresets))) : '—',
);
const popular = computed(() => catalog.query({ sort: 'popular' }).slice(0, 8));

onMounted(async () => {
  void catalog.ensureThumbnails();
  try {
    entries.value = await api.gallery.listPublic();
    if (hero.value) thumbs.request(hero.value.design);
  } finally {
    galleryLoading.value = false;
  }
});
</script>

<style scoped>
.hero {
  position: relative;
  overflow: hidden;
  margin-top: -64px;
  padding-top: 64px;
}
.hero-grid {
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  gap: 40px;
  align-items: center;
  padding-top: 56px;
  padding-bottom: 96px;
}
@media (max-width: 899px) {
  .hero-grid {
    grid-template-columns: 1fr;
    padding-top: 32px;
  }
}
.eyebrow {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(61, 219, 217, 0.14);
  color: var(--aq-aqua);
  font-weight: 600;
  font-size: 0.85rem;
}
.hero-title {
  font-size: clamp(2.1rem, 5vw, 3.4rem);
  line-height: 1.08;
  font-weight: 800;
  margin: 18px 0 14px;
  letter-spacing: -0.02em;
}
.hero-sub {
  font-size: 1.12rem;
  line-height: 1.6;
  color: #c4d8ea;
  max-width: 560px;
}
.hero-stats b {
  display: block;
  font-size: 1.5rem;
  color: #fff;
}
.hero-stats span {
  color: #9fb8cf;
  font-size: 0.85rem;
}
.frame {
  position: relative;
  border-radius: 20px;
  overflow: visible;
  background: #0b2236;
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.12);
}
.frame img,
.frame-placeholder {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  border-radius: 0 0 20px 20px;
}
.frame-bar {
  display: flex;
  gap: 6px;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 20px 20px 0 0;
}
.frame-bar span {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.25);
}
.floating-card {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  color: var(--aq-text);
  padding: 10px 14px;
  border-radius: 14px;
  box-shadow: var(--aq-shadow-lg);
}
.price-card {
  bottom: -18px;
  inset-inline-start: -14px;
}
.undo-card {
  top: 54px;
  inset-inline-end: -14px;
}
@media (max-width: 599px) {
  .floating-card {
    display: none;
  }
}
.wave {
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 100%;
  height: 60px;
}
.section-heading {
  font-size: 1.6rem;
  font-weight: 800;
  margin: 0 0 6px;
  letter-spacing: -0.01em;
}
.features {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}
@media (max-width: 1023px) {
  .features {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 520px) {
  .features {
    grid-template-columns: 1fr;
  }
}
.feature {
  padding: 22px;
}
.feature-icon {
  width: 50px;
  height: 50px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--aq-foam);
  color: var(--aq-turquoise);
}
.themes {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 14px;
}
@media (max-width: 1023px) {
  .themes {
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  }
}
.theme-card {
  color: #fff;
  text-decoration: none;
  padding: 20px;
  border-radius: var(--aq-radius);
  min-height: 150px;
  transition: transform 0.2s;
}
.theme-card:hover {
  transform: translateY(-3px);
}
.theme-card .text-caption {
  opacity: 0.85;
  line-height: 1.4;
}
.theme-nature {
  background: linear-gradient(145deg, #2f9e44, #0b4f3c);
}
.theme-dutch {
  background: linear-gradient(145deg, #e8590c, #7c2d12);
}
.theme-reef {
  background: linear-gradient(145deg, #1c7ed6, #0b2545);
}
.theme-minimal {
  background: linear-gradient(145deg, #868e96, #343a40);
}
.theme-jungle {
  background: linear-gradient(145deg, #5c940d, #2b3a0e);
}
.grid-3 {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 18px;
}
.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}
@media (max-width: 599px) {
  .product-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
}
.cta {
  border-radius: 24px;
  padding: 36px;
  display: flex;
  gap: 20px;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}
.cta-text {
  color: #c4d8ea;
}
</style>
