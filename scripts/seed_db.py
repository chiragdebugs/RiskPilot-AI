import argparse
import os
import sys

# Add backend directory to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))

from app.db.database import engine, Base, SessionLocal
from app.db.seed import seed_demo_data_if_empty


def main():
    parser = argparse.ArgumentParser(description="Idempotently seed RiskPilot AI demo database.")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Explicitly drop and recreate all tables before seeding (destructive; local dev only).",
    )
    parser.add_argument(
        "--count",
        type=int,
        default=105,
        help="Number of synthetic demo transactions to seed when database is empty.",
    )
    args = parser.parse_args()

    if args.reset:
        print("Resetting database tables (--reset flag supplied)...")
        Base.metadata.drop_all(bind=engine)

    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        result = seed_demo_data_if_empty(db, num_transactions=args.count)
        if result["seeded"]:
            print(f"Demo seeding completed: {result['transactions']} synthetic demo transactions inserted.")
        else:
            print(f"Skipped seeding: {result['reason']}.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
