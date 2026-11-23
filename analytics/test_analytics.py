import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.append(str(BASE_DIR))

os.environ.setdefault(
    "DJANGO_SETTINGS_MODULE",
    "backend.settings"
)

import django
django.setup()

from analytics.services.analytics import (
    get_top_scorer,
    get_most_assists,
    get_highest_rated
)
print("Top Scorer:")
print(get_top_scorer())

print("\nMost Assists:")
print(get_most_assists())

print("\nHighest Rated:")
print(get_highest_rated())