<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ExternalLink, Maximize2, RefreshCw } from 'lucide-vue-next'
import ToolPage from '@/components/layout/ToolPage.vue'

const frame = ref<HTMLIFrameElement | null>(null)
const reloadKey = ref(0)
const embedSrc = computed(() => `${import.meta.env.BASE_URL}crystal-viewer/index.html`)

function reload() {
  reloadKey.value++
  ElMessage.success('已重新载入三维晶胞')
}

function openNewWindow() {
  window.open(embedSrc.value, '_blank', 'noopener')
}

async function fullscreen() {
  const el = frame.value
  if (!el) return
  try {
    await el.requestFullscreen()
  } catch {
    ElMessage.warning('全屏失败，请改用「打开新窗口」。')
  }
}
</script>

<template>
  <ToolPage
    tool-id="crystal-viewer"
    title="三维晶胞查看器"
    subtitle="按空间群查看三维晶胞、Wyckoff 位置与原子点位。"
    doc="/docs/userguide/crystal-viewer"
    :show-state-actions="false"
  >
    <template #actions>
      <button type="button" class="btn" @click="reload"><RefreshCw /> 重新载入</button>
      <button type="button" class="btn" @click="openNewWindow"><ExternalLink /> 打开新窗口</button>
      <button type="button" class="btn" @click="fullscreen"><Maximize2 /> 进入全屏</button>
    </template>

    <div class="embed-shell">
      <iframe
        :key="reloadKey"
        ref="frame"
        :src="embedSrc"
        class="embed-frame"
        title="三维晶胞查看器"
        allow="fullscreen"
        allowfullscreen
        referrerpolicy="no-referrer"
      />
    </div>
    <p class="embed-note">如果视图没有显示，请在新窗口中打开。</p>
  </ToolPage>
</template>

<style scoped>
.embed-shell {
  width: 100%;
  height: calc(100vh - var(--topbar-h) - 190px);
  min-height: 520px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--surface-2);
  box-shadow: var(--shadow-card);
}

.embed-frame {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: #ffffff;
}

.embed-note {
  margin-top: 8px;
  font-size: 12.5px;
  color: var(--text-3);
}

@media (max-width: 900px) {
  .embed-shell {
    height: 72vh;
    min-height: 480px;
  }
}
</style>
