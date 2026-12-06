<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import {
  Atom,
  BookOpen,
  Compass,
  Info,
  Menu,
  Microscope,
  Moon,
  ScanLine,
  Search,
  Sun,
  Upload,
} from 'lucide-vue-next'
import BrandLogo from './BrandLogo.vue'
import { NAV_MODULES } from '@/config/navigation'
import { useQuickSearch } from '@/composables/useQuickSearch'
import { useSettingsStore } from '@/stores/settings'

const route = useRoute()
const settings = useSettingsStore()
const { openSearch } = useQuickSearch()

const ICONS: Record<string, typeof Upload> = {
  home: Compass,
  data: Upload,
  diffraction: ScanLine,
  crystal: Atom,
  micro: Microscope,
  docs: BookOpen,
  about: Info,
}

const tabs = computed(() => NAV_MODULES.filter((module) => module.key !== 'home'))

const activeKey = computed(() => {
  const key = route.meta.module as string | undefined
  if (key) return key
  if (route.path.startsWith('/docs')) return 'docs'
  if (route.path.startsWith('/about')) return 'about'
  if (route.path === '/') return 'home'
  return 'data'
})
</script>

<template>
  <header class="app-topbar">
    <div class="topbar-inner">
      <button
        class="mobile-menu"
        type="button"
        :aria-expanded="settings.mobileNavOpen"
        aria-label="打开导航"
        title="打开导航"
        @click="settings.toggleMobileNav()"
      >
        <Menu />
      </button>

      <RouterLink to="/" class="brand" aria-label="CrystalToolBox 首页">
        <span class="brand__mark"><BrandLogo /></span>
        <span class="brand__copy">CrystalToolBox</span>
      </RouterLink>

      <nav class="module-tabs" aria-label="功能模块">
        <RouterLink
          v-for="module in tabs"
          :key="module.key"
          :to="module.path"
          class="module-tab"
          :class="{ 'is-active': activeKey === module.key }"
          :aria-current="activeKey === module.key ? 'page' : undefined"
        >
          <component :is="ICONS[module.key] ?? Compass" class="module-tab__icon" />
          <span class="module-tab__label">{{ module.label }}</span>
        </RouterLink>
      </nav>

      <div class="topbar-actions">
        <button type="button" class="nav-search" title="搜索工具与文档（Ctrl / ⌘ + K）" @click="openSearch()">
          <Search class="nav-search__icon" />
          <span class="nav-search__text">搜索工具与文档</span>
          <kbd class="nav-search__key">Ctrl K</kbd>
        </button>

        <button
          type="button"
          class="nav-icon-btn"
          :title="settings.theme === 'dark' ? '切换到浅色外观' : '切换到深色外观'"
          :aria-label="settings.theme === 'dark' ? '切换到浅色外观' : '切换到深色外观'"
          @click="settings.toggleTheme()"
        >
          <Sun v-if="settings.theme === 'dark'" />
          <Moon v-else />
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-topbar {
  flex: 0 0 auto;
  position: relative;
  z-index: 30;
  background: var(--nav-bg-start);
  border-bottom: 1px solid var(--nav-border);
}

.topbar-inner {
  display: flex;
  align-items: stretch;
  gap: 0;
  height: var(--topbar-h);
  padding: 0;
}

/* ---------------------------------------------------------------- brand */

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 0 0 var(--sidebar-w);
  width: var(--sidebar-w);
  padding: 0 20px;
  color: var(--nav-text);
  text-decoration: none;
}

.brand:hover {
  text-decoration: none;
}

.brand__mark {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  color: var(--accent);
}

.brand__mark :deep(svg) {
  width: 100%;
  height: 100%;
}

.brand__copy {
  font-size: 16px;
  font-weight: 680;
  letter-spacing: -0.015em;
  white-space: nowrap;
}

/* ---------------------------------------------------------------- modules */

.module-tabs {
  display: flex;
  flex: 1 1 auto;
  align-items: stretch;
  gap: 2px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 0 6px;
}

.module-tabs::-webkit-scrollbar {
  display: none;
}

.module-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex: 0 0 auto;
  height: 100%;
  padding: 0 16px;
  color: var(--text-2);
  font-size: 13.5px;
  font-weight: 500;
  white-space: nowrap;
  text-decoration: none;
  border-radius: 8px 8px 0 0;
  transition:
    background var(--duration) var(--ease),
    color var(--duration) var(--ease);
}

.module-tab:hover {
  background: var(--nav-control-hover);
  color: var(--text);
  text-decoration: none;
}

.module-tab.is-active {
  color: var(--nav-active-text);
  font-weight: 650;
}

.module-tab.is-active::after {
  content: '';
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: -1px;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--accent);
}

.module-tab__icon {
  width: 16px;
  height: 16px;
  opacity: 0.9;
}

/* ---------------------------------------------------------------- actions */

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
  padding: 0 18px 0 12px;
}

.nav-search {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  width: clamp(200px, 18vw, 280px);
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--nav-control-border);
  border-radius: 8px;
  background: var(--nav-control-bg);
  color: var(--text-2);
  font-family: inherit;
  font-size: 13px;
  cursor: text;
  transition:
    background var(--duration) var(--ease),
    border-color var(--duration) var(--ease);
}

.nav-search:hover {
  background: var(--nav-control-hover);
  border-color: var(--border-strong);
}

.nav-search__icon {
  width: 16px;
  height: 16px;
  flex: 0 0 auto;
  opacity: 0.8;
}

.nav-search__text {
  flex: 1 1 auto;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nav-search__key {
  flex: 0 0 auto;
  height: 20px;
  padding: 0 5px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--surface);
  color: var(--text-3);
  font-family: var(--font-mono);
  font-size: 10.5px;
  line-height: 18px;
}

.nav-icon-btn {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--text-2);
  cursor: pointer;
  transition:
    background var(--duration) var(--ease),
    color var(--duration) var(--ease);
}

.nav-icon-btn:hover {
  background: var(--nav-control-hover);
  color: var(--text);
}

.nav-icon-btn svg {
  width: 18px;
  height: 18px;
}

.mobile-menu {
  display: none;
  place-items: center;
  width: 36px;
  height: 36px;
  margin-left: 10px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text-2);
  cursor: pointer;
}

.mobile-menu:hover {
  background: var(--nav-control-hover);
}

.mobile-menu svg {
  width: 18px;
  height: 18px;
}

@media (max-width: 1280px) {
  .module-tab {
    padding: 0 12px;
  }

  .topbar-actions {
    padding-right: 14px;
  }
}

@media (max-width: 1140px) {
  .nav-search {
    width: 190px;
  }

  .nav-search__key {
    display: none;
  }
}

@media (max-width: 1100px) {
  .module-tab__label {
    display: none;
  }

  .module-tab {
    padding: 0 14px;
  }
}

@media (max-width: 1024px) {
  .mobile-menu {
    display: grid;
  }

  .brand {
    flex-basis: auto;
    width: auto;
    padding-left: 8px;
  }
}

@media (max-width: 900px) {
  .nav-search {
    width: 170px;
  }
}

@media (max-width: 780px) {
  .brand__copy {
    display: none;
  }
}

@media (max-width: 640px) {
  .topbar-inner {
    gap: 2px;
  }

  .nav-search {
    width: 36px;
    padding: 0;
    justify-content: center;
  }

  .nav-search__text {
    display: none;
  }
}
</style>
