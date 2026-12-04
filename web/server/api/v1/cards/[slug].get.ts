import { cards } from '../../../../shared/api'
import { getCardDetail } from '../../../services/cards'
import { defineApiHandler } from '../../../utils/api-handler'
import { problems } from '../../../utils/problem'

export default defineApiHandler(cards.getCard, ({ db, params }) => {
  const card = getCardDetail(db, params.slug)
  if (!card) throw problems.notFound(`There is no card “${params.slug}”.`)
  return card
})
