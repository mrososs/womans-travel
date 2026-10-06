<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue';
import { iconRegistry } from './icon-registry';

/**
 * Icon — thin wrapper around the Lucide glyph set (1.75 stroke by default,
 * per the Durrah brand). Names are kebab-case, e.g. `map-pin`, `shield-check`.
 *
 * Known names resolve synchronously from a curated registry (tree-shaken);
 * any other name falls back to a lazily-loaded lookup over the full set.
 */
const props = withDefaults(
  defineProps<{
    name: string;
    size?: number;
    strokeWidth?: number;
    color?: string;
  }>(),
  { size: 20, strokeWidth: 1.75, color: 'currentColor' }
);

function toPascal(name: string): string {
  return name
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
}

const iconComponent = computed(() => {
  const known = iconRegistry[props.name];
  if (known) return known as Record<string, unknown>;
  const key = toPascal(props.name);
  if (!key) return null;
  // Runtime lookup keeps the build resilient to Lucide's icon renames; the
  // full set is only fetched when an unlisted icon name is actually used.
  return defineAsyncComponent(async () => {
    const all = (await import('lucide-vue-next')) as unknown as Record<string, unknown>;
    const found = (all[key] || all[`${key}Icon`]) as Record<string, unknown> | undefined;
    return found ?? { render: () => null };
  });
});
</script>

<template>
  <component
    :is="iconComponent"
    v-if="iconComponent"
    :size="size"
    :stroke-width="strokeWidth"
    :absolute-stroke-width="true"
    :color="color"
    aria-hidden="true"
  />
</template>
