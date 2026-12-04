<script setup lang="ts">
const { t } = useI18n()
const list = useTemplateRef<{ refresh: () => unknown }>('list')
</script>

<template>
  <AppPage
    :title="t('serverManagement.nav.webhooks')"
    heading
    :description="t('serverManagement.home.webhooksText')"
    width="default"
  >
    <template #actions>
      <PageReload :target="list" />
    </template>

    <MongocampWebhooks
      ref="list"
      hide-heading
      hide-refresh
    />
  </AppPage>
</template>
