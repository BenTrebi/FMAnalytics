from django.urls import path
from .views import analytics_summary, players_list, upload_report, get_csrf, uploads_list, register_user, login_user, logout_user,current_user, manage_report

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

    path(
        "auth/register/",
        register_user,
        name="register-user"
    ),

    path(
      "auth/login/",
      login_user,
      name="login-user"
    ),

    path(
        "auth/logout/",
        logout_user,
        name="logout-user"
    ),

    path(
      "auth/me/",
      current_user,
      name="current-user"
    ),

    path(
        "uploads/<int:upload_id>/",
        manage_report,
        name="manage-report"
    ),

]