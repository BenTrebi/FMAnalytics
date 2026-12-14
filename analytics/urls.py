from django.urls import path
from .views import analytics_summary, players_list, upload_report, get_csrf, uploads_list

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

    path(
        "uploads/",
        upload_report,
        name="upload-report"
    ),

    path(
      "csrf/",
      get_csrf,
      name="get-csrf"
    ),

    path(
      "uploads/list/",
      uploads_list,
      name="upload-list"
    ),
]