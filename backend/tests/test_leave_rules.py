from datetime import date

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app import leave_rules as rules
from app.db import Base
from app.leave_rules import LeaveError
from app.models import LeaveRequest, User


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
    Base.metadata.drop_all(engine)


@pytest.fixture
def people(db):
    manager = User(name="Maya Chen", role="manager", allowance_days=20)
    db.add(manager)
    db.flush()
    employee = User(name="Priya Sharma", role="employee", manager_id=manager.id, allowance_days=20)
    db.add(employee)
    db.commit()
    return manager, employee


def test_monday_to_friday_counts_five_days():
    assert rules.working_days(date(2025, 1, 6), date(2025, 1, 10)) == 5


def test_friday_to_monday_counts_two_days():
    assert rules.working_days(date(2025, 1, 10), date(2025, 1, 13)) == 2


def test_weekend_only_counts_zero_days():
    assert rules.working_days(date(2025, 1, 11), date(2025, 1, 12)) == 0


def test_end_before_start_is_refused():
    with pytest.raises(LeaveError):
        rules.working_days(date(2025, 1, 10), date(2025, 1, 6))


def test_request_over_balance_is_refused(db, people):
    _, employee = people
    with pytest.raises(LeaveError):
        rules.submit_request(db, employee, date(2025, 1, 6), date(2025, 2, 28), "Too long")
    assert db.query(LeaveRequest).count() == 0


def test_approval_deducts_days_once(db, people):
    manager, employee = people
    request = rules.submit_request(db, employee, date(2025, 1, 6), date(2025, 1, 10), "Trip")
    rules.decide(db, manager, request.id, "approve")
    assert rules.remaining_days(db, employee) == 15
    with pytest.raises(LeaveError):
        rules.decide(db, manager, request.id, "approve")
    assert rules.remaining_days(db, employee) == 15


def test_decline_leaves_balance_unchanged(db, people):
    manager, employee = people
    request = rules.submit_request(db, employee, date(2025, 1, 6), date(2025, 1, 10), "Trip")
    rules.decide(db, manager, request.id, "decline")
    assert rules.remaining_days(db, employee) == 20


def test_approval_refused_when_balance_is_short(db, people):
    manager, employee = people
    full = rules.submit_request(db, employee, date(2025, 1, 6), date(2025, 1, 31), "Full month")
    rules.decide(db, manager, full.id, "approve")
    extra = LeaveRequest(
        user_id=employee.id,
        start_date=date(2025, 2, 3),
        end_date=date(2025, 2, 3),
        reason="Extra",
        days=1,
        status="pending",
    )
    db.add(extra)
    db.commit()
    with pytest.raises(LeaveError) as error:
        rules.decide(db, manager, extra.id, "approve")
    assert error.value.status_code == 409
    assert extra.status == "pending"


def test_employee_cannot_decide(db, people):
    _, employee = people
    request = rules.submit_request(db, employee, date(2025, 1, 6), date(2025, 1, 10), "Trip")
    with pytest.raises(LeaveError) as error:
        rules.decide(db, employee, request.id, "approve")
    assert error.value.status_code == 403
