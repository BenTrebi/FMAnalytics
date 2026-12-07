from django.http import JsonResponse

from analytics.models import Player

from analytics.services.analytics import (
    get_top_scorer,
    get_most_assists,
    get_highest_rated,
    get_average_rating,
    get_total_goals,
    get_total_assists,
    get_player_count
)


def analytics_summary(request):

    top_scorer = get_top_scorer()
    most_assists = get_most_assists()
    highest_rated = get_highest_rated()

    return JsonResponse({
        "top_scorer": top_scorer.name,
        "top_scorer_goals": top_scorer.goals,

        "most_assists": most_assists.name,
        "most_assists_total": most_assists.assists,

        "highest_rated": highest_rated.name,
        "highest_rating": float(highest_rated.average_rating),

        "total_goals": get_total_goals(),
        "total_assists": get_total_assists(),
        "average_rating": round(
            float(get_average_rating()),
            2
        ),
        "player_count": get_player_count(),
    })


def players_list(request):

    players = Player.objects.all()

    data = []

    for player in players:
        data.append({
            "name": player.name,
            "position": player.position,
            "goals": player.goals,
            "assists": player.assists,
            "rating": player.average_rating
        })

    return JsonResponse(
        data,
        safe=False
    )