<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import CommandPalette from '@/components/layout/CommandPalette.vue'
import { useSettingsStore } from '@/stores/settings'
import { useProjectStore } from '@/stores/project'

const route = useRoute()
const settings = useSettingsStore()
const project = useProjectStore()
/** The home page uses the full canvas; tools and docs get the module sidebar. */
const isHome = computed(() => route.path === '/' || route.meta.module === 'home')

onMounted(() => {
  void project.restorePersisted()
})

watch(
  () => route.fullPath,
  () => {
    settings.mobileNavOpen = false
  },
)
</script>

<template>
  <div class="app-shell">
    <AppTopbar />

    <div class="app-body">
      <AppSidebar v-if="!isHome" />
      <main class="app-content" :class="{ 'is-home': isHome }">
        <RouterView v-slot="{ Component, route: currentRoute }">
          <component :is="Component" :key="currentRoute.path" />
        </RouterView>
      </main>
    </div>

    <CommandPalette />
    <div v-if="settings.mobileNavOpen" class="nav-overlay" @click="settings.mobileNavOpen = false" />
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100%;
  overflow: hidden;
  background: var(--bg);
}

.app-body {
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
  background: var(--workspace);
}

.app-content {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  background: var(--workspace);
  scrollbar-gutter: stable;
}

.app-main {
  position: relative;
  z-index: 1;
}

.app-content.is-home {
  background: var(--bg);
  scrollbar-gutter: auto;
}

.nav-overlay {
  position: fixed;
  inset: 0;
  z-index: 55;
  background: var(--overlay);
}

@media (max-width: 900px) {
  .app-content {
    background: var(--workspace);
  }
}
</style>
