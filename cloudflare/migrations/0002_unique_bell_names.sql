-- Keep the earliest registration for each name, then prevent future duplicates.
DELETE FROM bell_scores
WHERE id NOT IN (
  SELECT MIN(id)
  FROM bell_scores
  GROUP BY name COLLATE NOCASE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_bell_scores_name_unique
ON bell_scores (name COLLATE NOCASE);
