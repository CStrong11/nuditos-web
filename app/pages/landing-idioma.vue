<script setup lang="ts">
// Landing en otros idiomas, cada una con su dirección (/en, /pt, /fr) para que
// los buscadores puedan indexarlas. En español vive en "/".
definePageMeta({ layout: false, path: '/:idioma(en|pt|fr)' })
const lang = useRoute().params.idioma as 'en' | 'pt' | 'fr'
</script>

<template>
  <LandingHome :lang="lang" />
</template>
