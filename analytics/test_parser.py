from pathlib import Path
from parser import parse_fm_html

file_path = (
    Path(__file__).resolve().parent
    / "sample_data"
    # / "reordered_test.html"
    / "testprint.html"
)

with open(file_path, "rb") as file:
    players = parse_fm_html(file)

print(f"Successfully parsed {len(players)} players.")

for player in players[:5]:
    print(player)