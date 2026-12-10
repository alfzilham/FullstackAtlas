# Recommendation logic

The current finder splits a query into words and counts exact word containment in each project's title and problem text. Results are sorted by that count. This is text retrieval, not a quality score or compatibility guarantee. The stack builder lets users save combinations but explicitly does not evaluate compatibility. A future evidence-based recommender needs normalized constraints, traceable references, and validation against source cases.
