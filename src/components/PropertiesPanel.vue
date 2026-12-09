<template>
  <div>
    <template v-if="item && cat">
      <div class="row items-center no-wrap q-mb-md">
        <div class="avatar">
          <img v-if="thumb" :src="thumb" :alt="productName(cat)" />
          <q-icon v-else name="category" size="28px" />
        </div>
        <div class="col q-ml-md">
          <div class="text-subtitle1 text-weight-medium">{{ productName(cat) }}</div>
          <div class="text-caption text-muted">
            {{ t('categories.' + cat.category) }} · {{ formatPrice(effectivePrice(cat)) }}
          </div>
        </div>
      </div>
      <div class="text-caption text-muted q-mb-md">{{ productDescription(cat) }}</div>
      <q-banner v-if="design.overlapIds.includes(item.id)" dense rounded class="overlap-banner q-mb-md">
        <template #avatar><q-icon name="warning" color="negative" /></template>
        {{ t('builder.overlapItem') }}
      </q-banner>

      <div class="section-title q-mb-xs">{{ t('builder.props.position') }}</div>
      <div v-for="axis in posAxes" :key="axis.key" class="row items-center no-wrap q-gutter-x-sm">
        <span class="axis-label">{{ axis.label }}</span>
        <q-slider
          class="col"
          :model-value="item.position[axis.key]"
          :min="axis.min"
          :max="axis.max"
          :step="0.5"
          :disable="axis.min >= axis.max"
          color="primary"
          @update:model-value="(v) => setPos(axis.key, v)"
        />
        <span class="value">{{ round(item.position[axis.key]) }}</span>
      </div>

      <div class="section-title q-mt-md q-mb-xs">{{ t('builder.props.rotation') }}</div>
      <div class="row items-center no-wrap q-gutter-x-sm">
        <span class="axis-label">Y</span>
        <q-slider
          class="col"
          :model-value="rotationDeg"
          :min="-180"
          :max="180"
          :step="5"
          color="primary"
          @update:model-value="setRotation"
        />
        <span class="value">{{ Math.round(rotationDeg) }}°</span>
      </div>

      <div class="section-title q-mt-md q-mb-xs">{{ t('builder.props.size') }}</div>
      <div class="row items-center no-wrap q-gutter-x-sm">
        <span class="axis-label"><q-icon name="open_in_full" size="14px" /></span>
        <q-slider
          class="col"
          :model-value="uniformScale"
          :min="0.3"
          :max="3"
          :step="0.05"
          color="primary"
          @update:model-value="setScale"
        />
        <span class="value">{{ uniformScale.toFixed(2) }}×</span>
      </div>
      <div class="text-caption text-muted q-mb-md">
        {{ round(cat.defaultSize.x * item.scale.x) }} ×
        {{ round(cat.defaultSize.y * item.scale.y) }} ×
        {{ round(cat.defaultSize.z * item.scale.z) }} cm
      </div>

      <div class="section-title q-mb-xs">{{ t('builder.props.color') }}</div>
      <div class="row items-center q-gutter-sm q-mb-lg">
        <ColorSwatch
          :model-value="item.color ?? cat.color"
          @update:model-value="(c) => design.updateItem(item!.id, { color: c })"
        />
        <q-btn
          v-if="item.color"
          flat
          dense
          no-caps
          size="sm"
          icon="restart_alt"
          :label="t('builder.props.defaultColor')"
          @click="design.updateItem(item.id, { color: undefined })"
        />
      </div>

      <div class="row q-gutter-sm">
        <q-btn
          outline
          no-caps
          icon="content_copy"
          :label="t('builder.props.duplicate')"
          color="primary"
          @click="design.duplicateItem(item.id)"
        />
        <q-btn outline no-caps icon="restart_alt" :label="t('builder.props.reset')" color="grey-5" @click="reset" />
        <q-btn
          outline
          no-caps
          icon="delete"
          :label="t('common.remove')"
          color="negative"
          @click="design.removeItem(item.id)"
        />
      </div>
    </template>

    <div v-else class="text-center q-py-lg">
      <q-icon name="ads_click" size="40px" color="primary" />
      <div class="text-subtitle2 q-mt-sm">{{ t('builder.props.nothing') }}</div>
      <div class="text-caption text-muted">
        {{ t('builder.props.nothingHint') }}
      </div>
    </div>

    <template v-if="design.items.length">
      <q-separator class="q-my-lg" />
      <div class="section-title q-mb-sm">{{ t('builder.props.inTank', { n: formatNumber(design.items.length) }) }}</div>
      <q-list dense class="rounded-borders">
        <q-item
          v-for="row in placed"
          :key="row.id"
          clickable
          :active="row.id === design.selectedId"
          active-class="placed-active"
          @click="design.select(row.id)"
        >
          <q-item-section avatar><q-icon :name="row.icon" size="18px" /></q-item-section>
          <q-item-section>{{ row.name }}</q-item-section>
          <q-item-section v-if="design.overlapIds.includes(row.id)" side><q-icon name="warning" color="negative" size="16px" /></q-item-section>
          <q-item-section side>
            <q-btn
              flat
              round
              dense
              size="sm"
              icon="delete"
              :aria-label="t('common.remove')"
              @click.stop="design.removeItem(row.id)"
            />
          </q-item-section>
        </q-item>
      </q-list>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Vec3 } from '@/types';
import ColorSwatch from './ColorSwatch.vue';
import { useDesignStore } from '@/stores/design';
import { useCatalogStore } from '@/stores/catalog';
import { CATEGORIES } from '@/data/catalog';
import { boundsFor } from '@/utils/tank';
import { formatNumber, formatPrice, productDescription, productName, round } from '@/utils/format';
import { effectivePrice } from '@/domain/pricing';

const { t } = useI18n();
const design = useDesignStore();
const catalog = useCatalogStore();

const item = computed(() => design.selectedItem);
const cat = computed(() => design.selectedCatalog);
const thumb = computed(() => (cat.value ? catalog.imageOf(cat.value) : null));

const posAxes = computed(() => {
  if (!cat.value || !item.value) return [];
  const b = boundsFor(design.tank, cat.value.placement);
  const s = item.value.scale;
  const size = cat.value.defaultSize;
  const halfX = (size.x * s.x) / 2;
  const halfZ = (size.z * s.z) / 2;
  const h = size.y * s.y;
  const axes: Array<{ key: keyof Vec3; label: string; min: number; max: number }> = [
    {
      key: 'x',
      label: 'X',
      min: round(b.min.x + Math.min(halfX, halfZ)),
      max: round(b.max.x - Math.min(halfX, halfZ)),
    },
    {
      key: 'z',
      label: 'Z',
      min: round(b.min.z + Math.min(halfX, halfZ)),
      max: round(b.max.z - Math.min(halfX, halfZ)),
    },
  ];
  if (cat.value.placement !== 'top') {
    axes.push({
      key: 'y',
      label: 'Y',
      min: round(b.min.y),
      max: round(Math.max(b.min.y, b.max.y - h)),
    });
  }
  return axes;
});

const rotationDeg = computed(() => ((item.value?.rotation.y ?? 0) * 180) / Math.PI);
const uniformScale = computed(() => {
  const s = item.value?.scale;
  return s ? (s.x + s.y + s.z) / 3 : 1;
});

const placed = computed(() =>
  design.items.map((i) => {
    const c = catalog.get(i.catalogId);
    return {
      id: i.id,
      name: c ? productName(c) : i.catalogId,
      icon: CATEGORIES.find((k) => k.id === c?.category)?.icon ?? 'category',
    };
  }),
);

function setPos(axis: keyof Vec3, value: number | null): void {
  if (!item.value || value === null) return;
  design.updateItem(item.value.id, { position: { ...item.value.position, [axis]: value } });
}

function setRotation(value: number | null): void {
  if (!item.value || value === null) return;
  design.updateItem(item.value.id, {
    rotation: { ...item.value.rotation, y: (value * Math.PI) / 180 },
  });
}

function setScale(value: number | null): void {
  if (!item.value || value === null) return;
  design.updateItem(item.value.id, { scale: { x: value, y: value, z: value } });
}

function reset(): void {
  if (!item.value) return;
  design.updateItem(item.value.id, {
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  });
}
</script>

<style scoped>
.avatar {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background: radial-gradient(circle, rgba(34, 184, 207, 0.25), rgba(255, 255, 255, 0.03));
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.avatar img {
  max-width: 100%;
  max-height: 100%;
}
.axis-label {
  width: 18px;
  font-size: 0.75rem;
  color: #8fb3c9;
  text-align: center;
}
.value {
  width: 48px;
  text-align: right;
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
}
.overlap-banner {
  background: rgba(250, 82, 82, 0.12);
  color: #ffc9c9;
}
.placed-active {
  color: #22b8cf;
  background: rgba(34, 184, 207, 0.1);
}
</style>
