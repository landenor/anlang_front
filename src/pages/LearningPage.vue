<script setup lang="ts">
import { Icon as VanIcon } from 'vant'
import { RouterLink } from 'vue-router'
import robot from '../assets/learning-robot.webp'
import { learningModules } from '../utils/learning'
</script>

<template>
  <main class="learning-page">
    <div class="learning-content">
      <header class="learning-hero">
        <h1>Разговорный<br />английский с ИИ</h1>
        <div class="learning-intro">
          <img :src="robot" alt="" width="640" height="480" />
          <p><strong>Практикуй английский со мной!</strong><br />Говори, получай обратную связь и развивайся быстрее&nbsp;🚀</p>
        </div>
      </header>

      <section aria-labelledby="learning-modules-title">
        <div class="learning-modules-heading">
          <h2 id="learning-modules-title">Модули обучения</h2>
          <span>{{ learningModules.length }} модулей</span>
        </div>
        <ul class="learning-modules">
          <li v-for="module in learningModules" :key="module.number">
            <RouterLink :to="{ name: 'learning-module', params: { moduleNumber: module.number } }" class="learning-module-card">
              <span class="learning-module-icon" :data-color="module.color" aria-hidden="true">{{ module.icon }}</span>
              <span>{{ module.title }}</span>
              <van-icon name="arrow" class="learning-module-arrow" aria-hidden="true" />
            </RouterLink>
          </li>
        </ul>
      </section>
    </div>
  </main>
</template>

<style scoped>
.learning-page {
  --learning-text: #191531;
  --learning-muted: #61587e;
  --learning-surface: #ffffffc9;
  --learning-border: #fffc;
  --learning-shadow: #4a3b9221;
  --learning-pill: #e8e1ff;
  --learning-bubble: linear-gradient(132deg, #f3e5ff, #d9d3ff 65%, #cedefa);
  flex: 1;
  min-height: 0;
  overflow: auto;
  background:
    radial-gradient(ellipse at 2% 20%, #ebe0ff 0, transparent 55%),
    radial-gradient(ellipse at 98% 17%, #d7ecff 0, transparent 52%),
    linear-gradient(#f7f5ff, #f6f7fc);
  color: var(--learning-text);
}
.van-theme-dark .learning-page {
  --learning-text: #f5f0ff;
  --learning-muted: #c1b6dc;
  --learning-surface: #241e39e8;
  --learning-border: #55496e;
  --learning-shadow: #100d25a6;
  --learning-pill: #413361;
  --learning-bubble: linear-gradient(132deg, #49346c, #3a326c 65%, #2a4268);
  background:
    radial-gradient(ellipse at 2% 20%, #38274e 0, transparent 55%),
    radial-gradient(ellipse at 98% 17%, #233750 0, transparent 52%),
    linear-gradient(#1a1529, #161427);
}
.learning-content {
  width: min(100%, 760px);
  margin: 0 auto;
  padding: clamp(18px, 4vw, 28px) clamp(14px, 4vw, 28px) 14px;
}
.learning-hero h1 {
  margin: 0;
  font-size: clamp(24px, 7vw, 40px);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -.035em;
}
.learning-intro {
  display: grid;
  grid-template-columns: minmax(0, .93fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(6px, 3vw, 24px);
  max-width: 640px;
  margin: 8px auto 16px;
}
.learning-intro img {
  display: block;
  width: min(100%, 236px);
  height: auto;
  justify-self: center;
  filter: drop-shadow(0 6px 12px var(--learning-shadow));
}
.learning-intro p {
  position: relative;
  isolation: isolate;
  margin: 0;
  padding: clamp(11px, 3.2vw, 19px);
  padding-left: clamp(17px, 3.5vw, 21px);
  border: 1px solid var(--learning-border);
  border-radius: 22px;
  background: var(--learning-bubble);
  box-shadow: 0 5px 16px var(--learning-shadow);
  font-size: clamp(13px, 3.6vw, 18px);
  line-height: 1.35;
}
.learning-intro p::before {
  position: absolute;
  z-index: -1;
  bottom: 1px;
  left: -6px;
  width: 18px;
  height: 13px;
  border-bottom: 1px solid var(--learning-border);
  border-radius: 0 0 0 5px;
  background: inherit;
  transform: skewX(-38deg);
  content: '';
}
.learning-intro p::after {
  position: absolute;
  box-sizing: border-box;
  top: 14%;
  left: -23px;
  width: 36px;
  aspect-ratio: 1;
  border: 5px solid #fff;
  border-radius: 50%;
  background:
    linear-gradient(90deg, transparent 41%, #c8102e 41% 59%, transparent 59%),
    linear-gradient(0deg, transparent 41%, #c8102e 41% 59%, transparent 59%),
    linear-gradient(90deg, transparent 34%, #fff 34% 66%, transparent 66%),
    linear-gradient(0deg, transparent 34%, #fff 34% 66%, transparent 66%),
    linear-gradient(33deg, transparent 47%, #c8102e 47% 53%, transparent 53%),
    linear-gradient(-33deg, transparent 47%, #c8102e 47% 53%, transparent 53%),
    linear-gradient(33deg, transparent 42%, #fff 42% 58%, transparent 58%),
    linear-gradient(-33deg, transparent 42%, #fff 42% 58%, transparent 58%),
    #23427a;
  box-shadow: 0 3px 8px var(--learning-shadow);
  content: '';
}
.learning-modules-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 0 0 10px;
}
.learning-modules-heading h2 {
  margin: 0;
  font-size: clamp(19px, 4.7vw, 26px);
  font-weight: 800;
  letter-spacing: -.024em;
}
.learning-modules-heading span {
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--learning-pill);
  color: var(--learning-text);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
.learning-modules {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.learning-module-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: clamp(10px, 3vw, 18px);
  min-height: 52px;
  padding: 6px 11px 6px 8px;
  border: 1px solid var(--learning-border);
  border-radius: 15px;
  background: var(--learning-surface);
  box-shadow: 0 3px 8px var(--learning-shadow);
  color: inherit;
  font-size: clamp(14px, 3.8vw, 17px);
  font-weight: 700;
  line-height: 1.24;
}
.learning-module-card:hover {
  border-color: var(--van-primary-color);
}
.learning-module-icon {
  display: grid;
  width: clamp(38px, 10vw, 42px);
  aspect-ratio: 1;
  place-items: center;
  border-radius: 11px;
  background: linear-gradient(145deg, var(--icon-light), var(--icon-tint));
  font-size: clamp(20px, 5.5vw, 26px);
}
.learning-module-icon[data-color="green"] { --icon-light: #edfbe8; --icon-tint: #c3efc0; }
.learning-module-icon[data-color="blue"] { --icon-light: #e8f3ff; --icon-tint: #c6dbff; }
.learning-module-icon[data-color="violet"] { --icon-light: #f4e9ff; --icon-tint: #dfc7ff; }
.learning-module-icon[data-color="orange"] { --icon-light: #fff3e8; --icon-tint: #ffdab7; }
.learning-module-icon[data-color="sky"] { --icon-light: #e7f7ff; --icon-tint: #bde8ff; }
.learning-module-icon[data-color="pink"] { --icon-light: #ffedf7; --icon-tint: #ffcde8; }
.learning-module-icon[data-color="amber"] { --icon-light: #fff5e3; --icon-tint: #ffdf9f; }
.learning-module-arrow { color: var(--learning-muted); }
</style>
