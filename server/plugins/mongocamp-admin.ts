import { log } from 'evlog'
import { definePlugin } from 'nitro'
import { useRuntimeConfig } from 'nitro/runtime-config'

// The embedded server creates the user `admin` with a random password (printed at the first start). When
// runtimeConfig.consoleAdmin is set, that user exists as administrator with that password, so a fresh
// database can be signed into. Does nothing with an external server (MONGOCAMP_EXTERNAL=true).
export default definePlugin(async () => {
  const config = useRuntimeConfig()
  const { userId, password } = (config.consoleAdmin ?? {}) as { userId?: string, password?: string }
  if (!config.mongocampServer?.enabled || !userId || !password) {
    return
  }
  try {
    const holder = (await useMongocampCore()).context.auth.mongoHolder
    if (!holder) {
      return
    }
    if (await holder.findUserOption(userId)) {
      await holder.updatePassword(userId, password)
    }
    else {
      await holder.addUser({ userId, password, apiKey: null, roles: ['adminRole'] })
      log.info({ action: 'console-admin', result: 'created', userId })
    }
  }
  catch (error) {
    // Preparing the administrator must never stop the application
    log.warn({ action: 'console-admin', result: 'failed', userId, error: error instanceof Error ? error.message : String(error) })
  }
})
