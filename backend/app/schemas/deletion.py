from typing import Literal

from pydantic import BaseModel


class RecordDeletionResponse(BaseModel):
    outcome: Literal["deleted", "archived"]
    message: str
