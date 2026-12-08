from decimal import Decimal

from app.models.trip import TripStatus


ALLOWED_TRANSITIONS: dict[TripStatus, set[TripStatus]] = {
    TripStatus.PLANNED: {TripStatus.IN_TRANSIT, TripStatus.CANCELLED},
    TripStatus.IN_TRANSIT: {
        TripStatus.REACHED_DESTINATION,
        TripStatus.DELAYED,
        TripStatus.ON_HOLD,
        TripStatus.CANCELLED,
    },
    TripStatus.REACHED_DESTINATION: {TripStatus.COMPLETED},
    TripStatus.DELAYED: {
        TripStatus.IN_TRANSIT,
        TripStatus.REACHED_DESTINATION,
        TripStatus.ON_HOLD,
        TripStatus.CANCELLED,
    },
    TripStatus.ON_HOLD: {TripStatus.IN_TRANSIT, TripStatus.CANCELLED},
    TripStatus.COMPLETED: set(),
    TripStatus.CANCELLED: set(),
}


def validate_transition(previous: TripStatus, new: TripStatus) -> None:
    if new not in ALLOWED_TRANSITIONS[previous]:
        raise ValueError(f"Invalid trip transition: {previous.value} to {new.value}")


def calculate_distance(starting_odometer: Decimal, ending_odometer: Decimal) -> Decimal:
    if ending_odometer < starting_odometer:
        raise ValueError("Odometer cannot decrease")
    return ending_odometer - starting_odometer
