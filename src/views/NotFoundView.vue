<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next'
</script>

<template>
  <div class="page notfound">
    <div class="notfound__code mono">404</div>
    <h1>页面不存在</h1>
    <p>链接可能已过期，或页面地址有误。</p>
    <div class="btn-row">
      <el-button type="primary" @click="$router.push('/')"> <ArrowLeft class="btn-icon" /> 返回工作台 </el-button>
      <el-button plain @click="$router.push('/docs/userguide/getting-started')">用户指南</el-button>
    </div>
  </div>
</template>

<style scoped>
.notfound {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  text-align: center;
  gap: 8px;
}

.notfound__code {
  font-size: 64px;
  font-weight: 780;
  letter-spacing: -0.05em;
  line-height: 1;
  color: var(--accent);
  opacity: 0.88;
}

.notfound h1 {
  font-size: 22px;
  margin-top: 4px;
}

.notfound p {
  color: var(--text-3);
  font-size: 13px;
  margin-bottom: 8px;
}

.btn-icon {
  width: 13px;
  height: 13px;
  margin-right: 4px;
}
</style>
