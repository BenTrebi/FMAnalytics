from bs4 import BeautifulSoup

with open("analytics/sample_data/testprint.html", encoding="utf-8") as file:
    soup = BeautifulSoup(file, "html.parser")

tables = soup.find_all("table")

print(f"Found {len(tables)} tables")

if tables:
    rows = tables[0].find_all("tr")

    print(f"Found {len(rows)} rows")

    for row in rows[:5]:
        print(row.get_text(" | ", strip=True))