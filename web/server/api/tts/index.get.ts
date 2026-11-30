import { legacy } from '../../../shared/api'
import { defineApiHandler } from '../../utils/api-handler'

export default defineApiHandler(legacy.ttsWelcome, () => ({
  message: 'You have reached the deckbuilder!' as const,
}))
