<script setup lang="ts">
const { t } = useI18n()
const list = useTemplateRef<{ refresh: () => unknown }>('list')
</script>

<template>
  <AppPage
    :title="t('serverManagement.nav.maintenance')"
    heading
    :description="t('serverManagement.home.maintenanceText')"
    width="default"
  >
    <template #actions>
      <PageReload :target="list" />
    </template>

    <MongocampMaintenance
      ref="list"
      hide-heading
      hide-refresh
    />
  </AppPage>
</template>
