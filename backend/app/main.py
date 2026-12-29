from calendar import monthrange
from datetime import date
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import leave_rules as rules
from .db import get_db
from .leave_rules import LeaveError
from .models import LeaveRequest, User

app = FastAPI(title="Team Leave Planner API")


@app.exception_handler(LeaveError)
async def leave_error_handler(request, exc: LeaveError):
    return JSONResponse({"detail": exc.message}, status_code=exc.status_code)


class NewRequest(BaseModel):
    start_date: date | None = None
    end_date: date | None = None
    reason: str | None = None


class Decision(BaseModel):
    action: Literal["approve", "decline"]


def current_user(
    x_user_id: int | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    user = db.get(User, x_user_id) if x_user_id is not None else None
    if user is None:
        raise HTTPException(401, "Choose a sample user first.")
    return user


def manager_only(user: User = Depends(current_user)) -> User:
    if user.role != "manager":
        raise HTTPException(403, "Only managers can do this.")
    return user


def request_out(r: LeaveRequest) -> dict:
    return {
        "id": r.id,
        "user_id": r.user_id,
        "employee_name": r.user.name,
        "start_date": r.start_date.isoformat(),
        "end_date": r.end_date.isoformat(),
        "days": r.days,
        "reason": r.reason,
        "status": r.status,
        "created_at": r.created_at.isoformat() if r.created_at else None,
        "decided_at": r.decided_at.isoformat() if r.decided_at else None,
    }


@app.get("/api/users")
def list_users(db: Session = Depends(get_db)):
    users = db.scalars(select(User).order_by(User.role.desc(), User.name)).all()
    return [{"id": u.id, "name": u.name, "role": u.role} for u in users]


@app.get("/api/me/balance")
def my_balance(user: User = Depends(current_user), db: Session = Depends(get_db)):
    used = rules.approved_days(db, user.id)
    return {
        "allowance_days": user.allowance_days,
        "approved_days": used,
        "remaining_days": user.allowance_days - used,
    }


@app.get("/api/me/requests")
def my_requests(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(LeaveRequest)
        .where(LeaveRequest.user_id == user.id)
        .order_by(LeaveRequest.start_date.desc())
    ).all()
    return [request_out(r) for r in rows]


@app.post("/api/me/requests", status_code=201)
def submit_request(
    body: NewRequest,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    return request_out(rules.submit_request(db, user, body.start_date, body.end_date, body.reason))


@app.get("/api/team/requests")
def team_requests(manager: User = Depends(manager_only), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(LeaveRequest)
        .join(User, LeaveRequest.user_id == User.id)
        .where(User.manager_id == manager.id)
        .order_by(LeaveRequest.start_date)
    ).all()
    return [request_out(r) for r in rows]


@app.post("/api/requests/{request_id}/decision")
def decide_request(
    request_id: int,
    body: Decision,
    manager: User = Depends(manager_only),
    db: Session = Depends(get_db),
):
    return request_out(rules.decide(db, manager, request_id, body.action))


@app.get("/api/calendar")
def approved_calendar(
    month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    _: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    year, mon = (int(part) for part in month.split("-"))
    first = date(year, mon, 1)
    last = date(year, mon, monthrange(year, mon)[1])
    rows = db.scalars(
        select(LeaveRequest)
        .where(
            LeaveRequest.status == "approved",
            LeaveRequest.start_date <= last,
            LeaveRequest.end_date >= first,
        )
        .order_by(LeaveRequest.start_date)
    ).all()
    return [
        {
            "id": r.id,
            "employee_name": r.user.name,
            "start_date": r.start_date.isoformat(),
            "end_date": r.end_date.isoformat(),
            "days": r.days,
        }
        for r in rows
    ]
