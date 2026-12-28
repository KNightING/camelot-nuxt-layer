import { defineHandler, useRuntimeConfig } from 'nuxt/server'

export default defineHandler(() => useRuntimeConfig().public.version)
