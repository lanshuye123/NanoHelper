<script setup lang="ts">
import { nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import { BookOpen, Compass, Database, ExternalLink, Scale, ShieldCheck } from 'lucide-vue-next'

const route = useRoute()

watch(
  () => route.hash,
  async (hash) => {
    if (!hash) return
    await nextTick()
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  },
  { immediate: true },
)

const version = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.3.1'

const scope = [
  ['数据处理', '导入谱图，裁剪、平滑、扣背底、剥离 Kα2，导出 Jade 可读的两列数据。'],
  ['衍射模拟', '按晶体结构与带轴计算 SAED 斑点、XRD 理论谱、峰表与峰分析。'],
  ['晶体几何', '计算 d 值、晶面与晶向夹角、晶带轴、晶格参数，查看三维晶胞。'],
  ['显微分析', '测量 SEM/TEM 图像中的颗粒尺寸，指标化实验 SAED，计算电镜参数。'],
]
</script>

<template>
  <div class="page about">
    <header id="about-overview" class="about-head">
      <h1>CrystalToolBox</h1>
      <p class="about-head__lead">
        用于纳米材料、晶体学与电子显微分析的工具。导入谱图或晶体结构，完成计算，导出可继续处理的数据。
      </p>
      <p class="about-head__version">版本 {{ version }}</p>
    </header>

    <div class="about-grid">
      <section id="about-scope" class="about-block">
        <h2><Compass /> 功能范围</h2>
        <dl class="scope-list">
          <div v-for="[name, desc] in scope" :key="name" class="scope-row">
            <dt>{{ name }}</dt>
            <dd>{{ desc }}</dd>
          </div>
        </dl>
      </section>

      <section id="about-data" class="about-block">
        <h2><Database /> 数据来源</h2>
        <p>
          原子散射因子采用 Waasmaier–Kirfel 参数化，数据取自 International Tables for Crystallography Vol. C。
          空间群与 Wyckoff 位置采用 International Tables for Crystallography 的标准内容。
        </p>
        <p>
          倒易基矢采用晶体学约定（省去 2π），晶带方程为
          <span class="mono">hu + kv + lw = 0</span>，结构因子为
          <span class="mono">F = Σ f exp(2πi(hx + ky + lz))</span>。
        </p>
      </section>

      <section id="about-data-records" class="about-block">
        <h2><ShieldCheck /> 数据与记录</h2>
        <p>
          导入的文件、处理步骤和计算结果保存在这台电脑上。关闭页面再打开，工作内容仍在。
          更换电脑或清除本站保存的内容之前，请先导出工程文件与需要的结果。
        </p>
      </section>

      <section id="about-docs" class="about-block">
        <h2><BookOpen /> 使用文档</h2>
        <p>
          第一次使用请读<a href="#/docs/userguide/getting-started">快速开始</a>。按任务查找步骤，可看<a
            href="#/docs/cookbook/raman-to-jade"
            >实战手册</a
          >；文件格式、公式与参数说明在<a href="#/docs/reference/tools">功能说明</a>。
        </p>
      </section>

      <section id="about-limits" class="about-block about-block--wide">
        <h2><ExternalLink /> 适用范围</h2>
        <p>
          本工具用于教学辅助与数据整理，不替代 Rietveld 精修、晶体结构解析或仪器厂商软件。SAED
          采用运动学近似，未考虑动力学散射、HOLZ 与样品厚度；SAED 指标化只用两个斑点，带轴存在 180°
          不确定性。XRD 强度为相对值，未包含仪器几何与样品吸收的完整校正。晶格参数精修只使用峰位；颗粒自动识别不区分粘连颗粒。
        </p>
      </section>

      <section id="about-cite" class="about-block about-block--wide">
        <h2><Scale /> 引用与许可</h2>
        <p>在课程作业或论文中使用本工具，可按下列格式引用：</p>
        <pre class="cite">@software{crystaltoolbox,
  title   = {CrystalToolBox: 纳米材料与晶体学工具箱},
  version = { {{ version }} },
  note    = {教学与科研辅助}
}</pre>
        <p class="about-note">
          代码以 MIT 许可发布。第三方数据遵循其原始许可。遇到文件无法解析时，请保留原始文件以便排查。
        </p>
      </section>
    </div>

    <footer class="about-foot">
      <RouterLink to="/docs/reference/changelog">版本记录</RouterLink>
      <RouterLink to="/">返回工作台</RouterLink>
    </footer>
  </div>
</template>

<style scoped>
.about {
  max-width: 1040px;
  padding: 32px 32px 64px;
}

.about section[id],
.about header[id] {
  scroll-margin-top: 16px;
}

/* ------------------------------------------------------------- head */

.about-head {
  padding-bottom: 22px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 8px;
}

.about-head h1 {
  font-size: 32px;
  font-weight: 740;
  letter-spacing: -0.03em;
  color: var(--text);
}

.about-head__lead {
  max-width: 720px;
  margin-top: 8px;
  font-size: 14.5px;
  line-height: 1.8;
  color: var(--text-2);
}

.about-head__version {
  margin-top: 10px;
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--text-3);
}

/* ------------------------------------------------------------- blocks */

.about-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 36px;
}

.about-block {
  padding: 24px 0;
  border-bottom: 1px solid var(--border-soft);
}

.about-block--wide {
  grid-column: 1 / -1;
}

.about-block h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  font-size: 15px;
  font-weight: 680;
  color: var(--text);
}

.about-block h2 svg {
  width: 16px;
  height: 16px;
  color: var(--accent);
}

.about-block p {
  font-size: 13.5px;
  line-height: 1.85;
  color: var(--text-2);
}

.about-block p + p {
  margin-top: 8px;
}

.about-block a {
  color: var(--accent);
}

.about-note {
  margin-top: 12px;
  color: var(--text-3) !important;
  font-size: 12.5px !important;
}

/* ------------------------------------------------------------- scope */

.scope-list {
  margin: 0;
}

.scope-row {
  display: grid;
  grid-template-columns: 84px minmax(0, 1fr);
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid var(--border-soft);
}

.scope-row:last-child {
  border-bottom: none;
}

.scope-row dt {
  font-size: 13.5px;
  font-weight: 650;
  color: var(--text);
}

.scope-row dd {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--text-2);
}

/* ------------------------------------------------------------- cite */

.cite {
  margin: 10px 0 0;
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--code-bg);
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.75;
  color: var(--text-2);
  overflow-x: auto;
}

/* ------------------------------------------------------------- foot */

.about-foot {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-top: 24px;
  font-size: 13px;
  color: var(--text-3);
}

.about-foot a:last-child {
  margin-left: auto;
}

@media (max-width: 900px) {
  .about {
    padding: 22px 16px 44px;
  }

  .about-head h1 {
    font-size: 27px;
  }

  .about-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
