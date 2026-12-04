import { meta } from '../../shared/api'
import { defineApiHandler } from '../utils/api-handler'

export default defineApiHandler(meta.health, () => ({ status: 'ok' as const }))
