from bs4 import BeautifulSoup

with open("analytics/sample_data/testprint.html", encoding="utf-8") as file:
    soup = BeautifulSoup(file, "html.parser")

tables = soup.find_all("table")
rows = tables[0].find_all("tr")

for row in rows[1:]:
    columns = row.find_all("td")

    values = [
        column.get_text(strip=True)
        for column in columns
    ]

    if len(values) < 13:
        continue

    player = {
        "name": values[2],
        "position": values[3],
        "goals": int(values[10]) if values[10].isdigit() else 0,
        "assists": int(values[11]) if values[11].isdigit() else 0,
        "rating": float(values[12]) if values[12] != "-" else None
    }

    print(player)