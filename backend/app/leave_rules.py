from datetime import date, datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import LeaveRequest, User


class LeaveError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def working_days(start: date, end: date) -> int:
    if end < start:
        raise LeaveError("End date cannot be before start date.")
    total = (end - start).days + 1
    full_weeks, extra = divmod(total, 7)
    count = full_weeks * 5
    for offset in range(extra):
        if (start.weekday() + offset) % 7 < 5:
            count += 1
    return count


def approved_days(db: Session, user_id: int) -> int:
    total = db.scalar(
        select(func.coalesce(func.sum(LeaveRequest.days), 0)).where(
            LeaveRequest.user_id == user_id, LeaveRequest.status == "approved"
        )
    )
    return int(total)


def remaining_days(db: Session, user: User) -> int:
    return user.allowance_days - approved_days(db, user.id)


def submit_request(
    db: Session,
    user: User,
    start: date | None,
    end: date | None,
    reason: str | None,
) -> LeaveRequest:
    if start is None or end is None:
        raise LeaveError("Start and end dates are required.")
    days = working_days(start, end)
    reason = (reason or "").strip()
    if not reason:
        raise LeaveError("A reason is required.")
    if days == 0:
        raise LeaveError("The request covers only weekend days. Pick at least one working day.")
    remaining = remaining_days(db, user)
    if days > remaining:
        raise LeaveError(f"You requested {days} days but only {remaining} days remain.")
    request = LeaveRequest(
        user_id=user.id,
        start_date=start,
        end_date=end,
        reason=reason,
        days=days,
        status="pending",
    )
    db.add(request)
    db.commit()
    db.refresh(request)
    return request


def decide(db: Session, manager: User, request_id: int, action: str) -> LeaveRequest:
    request = db.get(LeaveRequest, request_id, with_for_update=True)
    if request is None:
        raise LeaveError("Request not found.", 404)
    employee = db.get(User, request.user_id, with_for_update=True)
    if manager.role != "manager" or employee.manager_id != manager.id:
        raise LeaveError("Only the employee's manager can decide this request.", 403)
    if request.status != "pending":
        raise LeaveError(f"This request is already {request.status}.", 409)
    if action == "approve":
        remaining = remaining_days(db, employee)
        if request.days > remaining:
            raise LeaveError(
                f"Not enough leave: {request.days} days requested, {remaining} remain.", 409
            )
        request.status = "approved"
    else:
        request.status = "declined"
    request.decided_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(request)
    return request
