from django.shortcuts import render

from django.http import JsonResponse
from analytics.services.analytics import (
    get_top_scorer,
    get_most_assists,
    get_highest_rated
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
    })
