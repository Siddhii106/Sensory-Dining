from django.urls import path

from ambience.views import OrderAmbienceView, AmbienceSessionView, AmbienceControlView

urlpatterns = [
    path("orders/<int:order_id>/ambience/", OrderAmbienceView.as_view(), name="order-ambience"),
    path(
        "orders/<int:order_id>/ambience/", AmbienceSessionView.as_view(), name="order-ambience-control",
    ),
]