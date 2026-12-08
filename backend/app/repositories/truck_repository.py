from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.truck import Truck


class TruckRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self, company_id: UUID) -> list[Truck]:
        return list(self.db.scalars(select(Truck).where(Truck.company_id == company_id, Truck.is_active)))

    def get(self, company_id: UUID, truck_id: UUID) -> Truck | None:
        return self.db.scalar(
            select(Truck).where(Truck.company_id == company_id, Truck.id == truck_id)
        )

    def add(self, truck: Truck) -> Truck:
        self.db.add(truck)
        self.db.flush()
        return truck
