from datetime import date, datetime, timedelta, timezone

from .db import SessionLocal
from .leave_rules import working_days
from .models import LeaveRequest, User

MANAGERS = ["Maya Chen", "Daniel Okafor"]

EMPLOYEES = [
    ("Priya Sharma", "Maya Chen"),
    ("Tom Walker", "Maya Chen"),
    ("Aisha Khan", "Maya Chen"),
    ("Lucas Meyer", "Daniel Okafor"),
    ("Sofia Rossi", "Daniel Okafor"),
    ("Ben Carter", "Daniel Okafor"),
]

# (employee, start offset in days from this Monday, end offset, reason, status)
REQUESTS = [
    ("Priya Sharma", 7, 11, "Family wedding", "approved"),
    ("Priya Sharma", 28, 30, "Visiting relatives", "pending"),
    ("Tom Walker", -7, -3, "Moving house", "approved"),
    ("Tom Walker", 14, 15, "Long weekend trip", "declined"),
    ("Aisha Khan", 2, 3, "Dentist and rest", "approved"),
    ("Aisha Khan", 21, 25, "Summer holiday", "pending"),
    ("Lucas Meyer", 4, 4, "Doctor appointment", "pending"),
    ("Lucas Meyer", 10, 12, "Family event", "declined"),
    ("Sofia Rossi", 0, 1, "Personal errand", "approved"),
    ("Sofia Rossi", 35, 39, "Summer holiday", "pending"),
    ("Ben Carter", 21, 23, "Training course", "approved"),
    ("Ben Carter", 7, 8, "Moving flat", "pending"),
]


def seed() -> None:
    with SessionLocal() as db:
        if db.query(User).first() is not None:
            return
        today = date.today()
        monday = today - timedelta(days=today.weekday())
        managers = {name: User(name=name, role="manager", allowance_days=20) for name in MANAGERS}
        db.add_all(managers.values())
        db.flush()
        employees = {
            name: User(name=name, role="employee", manager_id=managers[manager].id, allowance_days=20)
            for name, manager in EMPLOYEES
        }
        db.add_all(employees.values())
        db.flush()
        now = datetime.now(timezone.utc)
        for name, start_offset, end_offset, reason, status in REQUESTS:
            start = monday + timedelta(days=start_offset)
            end = monday + timedelta(days=end_offset)
            db.add(
                LeaveRequest(
                    user_id=employees[name].id,
                    start_date=start,
                    end_date=end,
                    reason=reason,
                    days=working_days(start, end),
                    status=status,
                    decided_at=None if status == "pending" else now,
                )
            )
        db.commit()


if __name__ == "__main__":
    seed()
