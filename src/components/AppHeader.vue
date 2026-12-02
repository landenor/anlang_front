<script setup lang="ts">
import { NavBar as VanNavBar } from 'vant'
import { useRouter } from 'vue-router'

const props = defineProps<{ title: string; backTo?: string }>()
const router = useRouter()
</script>
<template>
  <van-nav-bar :title="title" :left-arrow="!!backTo" @click-left="props.backTo && router.push(props.backTo)">
    <template v-if="$slots.right" #right><slot name="right" /></template>
  </van-nav-bar>
</template>
