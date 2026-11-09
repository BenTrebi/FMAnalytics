import os
import sys
from pathlib import Path

# Add project root to Python path
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.append(str(BASE_DIR))

os.environ.setdefault(
    "DJANGO_SETTINGS_MODULE",
    "backend.settings"
)

import django
django.setup()

from bs4 import BeautifulSoup
from django.contrib.auth.models import User
from analytics.models import Upload, Player

# Get the first user in the database
user = User.objects.first()

if not user:
    raise Exception(
        "No users found. Run 'python manage.py createsuperuser' first."
    )

# Create upload record
upload = Upload.objects.create(
    user=user,
    file_name="testprint.html"
)

# Open HTML report
with open(
    "analytics/sample_data/testprint.html",
    encoding="utf-8"
) as file:
    soup = BeautifulSoup(file, "html.parser")

tables = soup.find_all("table")
rows = tables[0].find_all("tr")

# Save players
for row in rows[1:]:
    columns = row.find_all("td")

    values = [
        column.get_text(strip=True)
        for column in columns
    ]

    if len(values) < 13:
        continue

    goals = int(values[10]) if values[10].isdigit() else 0
    assists = int(values[11]) if values[11].isdigit() else 0

    rating = None
    if values[12] != "-":
        rating = float(values[12])

    Player.objects.create(
        upload=upload,
        name=values[2],
        position=values[3],
        goals=goals,
        assists=assists,
        average_rating=rating
    )

print("Player import complete.")