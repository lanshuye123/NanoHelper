<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight, BookOpen, Upload } from 'lucide-vue-next'
import { NAV_MODULES } from '@/config/navigation'
import { tools } from '@/tools/registry'
import { useProjectStore } from '@/stores/project'
import UiButton from '@/components/ui/UiButton.vue'

const project = useProjectStore()

const modules = NAV_MODULES.filter((module) => ['data', 'diffraction', 'crystal', 'micro'].includes(module.key))

const moduleTools = computed(() =>
  modules.map((module) => ({
    ...module,
    items: tools
      .filter((tool) => tool.group === module.key)
      .map((tool) => ({ id: tool.id, label: tool.task, path: tool.path })),
  })),
)

const currentSummary = computed(() => {
  if (!project.hasData) return ''
  const meta = project.derived?.meta
  const range = project.derivedRange
  const parts: string[] = []
  const label = meta?.xLabel ?? 'X'
  const unit = meta?.xUnit ?? ''
  if (range) parts.push(`${label} ${range.xMin.toFixed(2)}–${range.xMax.toFixed(2)} ${unit}`.trim())
  if (project.steps.length) parts.push(`${project.steps.length} 个处理步骤`)
  return parts.join(' · ')
})

const docLinks = [
  { label: '快速开始', path: '/docs/userguide/getting-started' },
  { label: '实战手册', path: '/docs/cookbook/raman-to-jade' },
  { label: '功能说明', path: '/docs/reference/tools' },
]
</script>

<template>
  <div class="page home">
    <header class="home-head">
      <div>
        <h1 class="home-head__title">工作台</h1>
      </div>
      <div class="home-head__actions">
        <UiButton to="/docs/userguide/getting-started" :icon="BookOpen">用户指南</UiButton>
      </div>
    </header>

    <section v-if="project.hasData" class="continue" aria-label="当前数据">
      <div class="continue__main">
        <span class="continue__label">当前数据</span>
        <h2 class="continue__name">{{ project.source?.name ?? '未命名数据' }}</h2>
        <p class="continue__meta">{{ currentSummary }}</p>
      </div>
      <div class="continue__actions">
        <UiButton to="/data/import" variant="primary">继续处理</UiButton>
        <UiButton to="/data/jade">导出到 Jade</UiButton>
      </div>
    </section>

    <section v-else class="start" aria-label="开始使用">
      <div class="start__main">
        <span class="start__icon"><Upload /></span>
        <div>
          <h2 class="start__title">先导入一份数据</h2>
          <p class="start__meta">CSV、TXT、XY、DIF、XRDML，或直接粘贴两列数值。</p>
        </div>
      </div>
      <div class="start__actions">
        <UiButton to="/data/import" variant="primary">导入数据</UiButton>
      </div>
    </section>

    <section class="tools" aria-label="工具">
      <div class="tools__head">
        <h2 class="tools__title">全部工具</h2>
      </div>

      <div class="tool-groups">
        <article
          v-for="module in moduleTools"
          :key="module.key"
          class="tool-group"
          :style="{ '--group-accent': module.accent }"
        >
          <header class="tool-group__head">
            <span class="tool-group__icon"><component :is="module.icon" /></span>
            <h3 class="tool-group__name">{{ module.label }}</h3>
          </header>
          <ul class="tool-group__list">
            <li v-for="item in module.items" :key="item.id">
              <RouterLink :to="item.path">
                <span>{{ item.label }}</span>
                <ArrowRight class="tool-group__arrow" />
              </RouterLink>
            </li>
          </ul>
        </article>
      </div>
    </section>

    <footer class="home-foot">
      <span class="home-foot__title">文档</span>
      <RouterLink v-for="doc in docLinks" :key="doc.path" :to="doc.path">{{ doc.label }}</RouterLink>
      <RouterLink to="/about" class="home-foot__about">关于与说明</RouterLink>
    </footer>
  </div>
</template>

<style scoped>
.home {
  max-width: 1360px;
  padding: 32px 32px 56px;
}

/* ------------------------------------------------------------- head */

.home-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
  margin-bottom: 22px;
}

.home-head__title {
  font-size: 30px;
  font-weight: 740;
  letter-spacing: -0.03em;
  line-height: 1.2;
  color: var(--text);
}

.home-head__actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

/* ------------------------------------------------------------- continue */

.continue,
.start {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
  padding: 22px 24px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.continue {
  border-left: 3px solid var(--accent);
}

.continue__label,
.start__meta {
  font-size: 12.5px;
  color: var(--text-3);
}

.continue__name,
.start__title {
  margin-top: 3px;
  font-size: 18px;
  font-weight: 680;
  color: var(--text);
  line-height: 1.35;
  word-break: break-all;
}

.continue__meta {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-2);
}

.continue__actions,
.start__actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.start__main {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.start__icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex: 0 0 auto;
  border-radius: 12px;
  background: var(--accent-soft);
  color: var(--accent);
}

.start__icon svg {
  width: 20px;
  height: 20px;
}

.start__meta {
  margin-top: 3px;
  line-height: 1.55;
}

/* ------------------------------------------------------------- tools */

.tools {
  margin-top: 30px;
}

.tools__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.tools__title {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text);
}

.tool-groups {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  align-items: start;
}

.tool-group {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 16px 16px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
}

.tool-group__head {
  display: flex;
  align-items: center;
  gap: 9px;
  padding-bottom: 11px;
  border-bottom: 1px solid var(--border-soft);
}

.tool-group__icon {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  border-radius: 8px;
  background: color-mix(in srgb, var(--group-accent) 11%, var(--surface));
  color: var(--group-accent);
}

.tool-group__icon svg {
  width: 15px;
  height: 15px;
}

.tool-group__name {
  font-size: 14px;
  font-weight: 680;
  color: var(--text);
}

.tool-group__list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2px 18px;
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
}

.tool-group__list a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 4px;
  border-radius: 6px;
  color: var(--text-2);
  font-size: 13.5px;
  line-height: 1.45;
  text-decoration: none;
  transition:
    color var(--duration) var(--ease),
    background var(--duration) var(--ease);
}

.tool-group__list a:hover {
  background: color-mix(in srgb, var(--group-accent) 7%, var(--surface));
  color: var(--group-accent);
  text-decoration: none;
}

.tool-group__arrow {
  width: 13px;
  height: 13px;
  flex: 0 0 auto;
  opacity: 0;
  transition: opacity var(--duration) var(--ease);
}

.tool-group__list a:hover .tool-group__arrow {
  opacity: 1;
}

/* ------------------------------------------------------------- foot */

.home-foot {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
  margin-top: 34px;
  padding-top: 16px;
  border-top: 1px solid var(--border-soft);
  font-size: 12.5px;
  color: var(--text-3);
}

.home-foot__title {
  font-weight: 650;
  color: var(--text-2);
}

.home-foot a {
  color: var(--text-2);
}

.home-foot__about {
  margin-left: auto;
}

/* ------------------------------------------------------------- responsive */

@media (max-width: 1100px) {
  .tool-groups {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 900px) {
  .home {
    padding: 22px 16px 40px;
  }

  .home-head__title {
    font-size: 25px;
  }
}

@media (max-width: 640px) {
  .tool-groups {
    grid-template-columns: minmax(0, 1fr);
  }

  .tool-group__list {
    grid-template-columns: minmax(0, 1fr);
  }

  .continue,
  .start {
    padding: 18px;
  }

  .home-foot__about {
    margin-left: 0;
  }
}
</style>
