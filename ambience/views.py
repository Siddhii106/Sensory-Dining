# ambience/views.py
from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ambience.models import AmbienceSession, Order
from ambience.serializers import ControlSerializer, VibeInputSerializer
from ambience.services.recommendation import AmbienceUnavailable, VibeInput
from ambience.services.session import apply_control, session_state, start_session
from ambience.services.track_provider import SpotifyTrackProvider

track_provider = SpotifyTrackProvider(
    settings.SPOTIFY_CLIENT_ID,
    settings.SPOTIFY_CLIENT_SECRET,
)


def _owned_session(request, order_id: int) -> AmbienceSession:
    return get_object_or_404(
        AmbienceSession.objects.select_related("order"),
        order__pk=order_id,
        order__user=request.user,   # ownership enforced in the query
    )


class AmbienceSessionView(APIView):
    """GET returns the current state. POST creates the session at checkout."""

    permission_classes = [IsAuthenticated]

    def get(self, request, order_id: int):
        return Response(session_state(_owned_session(request, order_id)))

    def post(self, request, order_id: int):
        order = get_object_or_404(
            Order.objects.prefetch_related("items__menu_item"),
            pk=order_id,
            user=request.user,
        )
        serializer = VibeInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        vibe = VibeInput(**serializer.validated_data)

        try:
            session = start_session(order, vibe, track_provider)
        except AmbienceUnavailable as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)

        return Response(session_state(session), status=status.HTTP_201_CREATED)


class AmbienceControlView(APIView):
    """POST {action} to play, pause, skip, or go back. Returns the new state."""

    permission_classes = [IsAuthenticated]

    def post(self, request, order_id: int):
        session = _owned_session(request, order_id)
        serializer = ControlSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            session = apply_control(session, serializer.validated_data["action"])
        except AmbienceUnavailable as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)

        return Response(session_state(session), status=status.HTTP_200_OK)