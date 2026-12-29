<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Nuevo producto — Admin NuditosCol' })
</script>

<template>
  <AdminShell>
    <div class="mx-auto max-w-xl">
      <div class="mb-5">
        <NuxtLink to="/panel/catalogo" class="text-sm text-texto2 hover:text-rosa">← Volver</NuxtLink>
        <h1 class="mt-1 text-2xl font-bold text-texto">Nuevo producto</h1>
      </div>
      <CatalogoForm />
    </div>
  </AdminShell>
</template>
