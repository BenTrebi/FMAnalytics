from bs4 import BeautifulSoup


def parse_fm_html(file):
    soup = BeautifulSoup(file, "html.parser")

    tables = soup.find_all("table")

    if not tables:
        raise ValueError("No tables found in the uploaded report.")

    rows = tables[0].find_all("tr")

    players = []

    for row in rows[1:]:
        columns = row.find_all("td")

        values = [
            column.get_text(strip=True)
            for column in columns
        ]

        if len(values) < 13:
            continue

        if not values[2]:
            continue

        goals = int(values[10]) if values[10].isdigit() else 0
        assists = int(values[11]) if values[11].isdigit() else 0

        rating = None

        if values[12] not in ("", "-"):
            rating = float(values[12])

        player = {
            "name": values[2],
            "position": values[3],
            "goals": goals,
            "assists": assists,
            "average_rating": rating
        }

        players.append(player)

    if not players:
        raise ValueError("No valid player records found in the report.")

    return players