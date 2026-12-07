from django.urls import path
from .views import analytics_summary, players_list

urlpatterns = [

    path(
        'summary/',
        analytics_summary,
        name='analytics-summary'
    ),

    path(
        'players/',
        players_list,
        name='players-list'
    ),
]