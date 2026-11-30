-- Full-text index over card slug, name, traits and rules text.
-- Card data is reference data, so the seed loader rebuilds this table after loading cards.
CREATE VIRTUAL TABLE `cards_fts` USING fts5(
  `card_id` UNINDEXED,
  `slug`,
  `name`,
  `traits`,
  `text`,
  tokenize = 'unicode61 remove_diacritics 2',
  prefix = '2 3'
);
